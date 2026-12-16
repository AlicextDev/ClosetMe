/**
 * Cloud Functions do ClosetMe.
 *
 * As chaves da Gemini e da Poof ficam apenas aqui, como segredos do servidor
 * (Secret Manager). O app chama estas funções com o usuário autenticado e nunca
 * vê as chaves (RNF01 / RNF13).
 */
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { defineSecret } from "firebase-functions/params";
import { setGlobalOptions } from "firebase-functions/v2";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";

initializeApp();

// Mantenha igual a EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION no app.
setGlobalOptions({ region: "southamerica-east1", maxInstances: 5 });

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const POOF_API_KEY = defineSecret("POOF_API_KEY");

/** Limite de chamadas de IA por usuário por dia, para proteger a cota das APIs pagas. */
const DAILY_AI_LIMIT = 60;
/** ~6 MB de base64 ≈ 4,5 MB de imagem; o app envia fotos de ~800 px, bem menores. */
const MAX_BASE64_LENGTH = 6_000_000;

const CATEGORIES = ["top", "bottom", "one_piece", "shoes", "accessory"];
const COLORS = ["black", "white", "gray", "blue", "green", "pink"];
const STYLES = ["casual", "elegant", "sporty", "minimalist", "creative"];
const SEASONS = ["summer", "winter", "mid_season", "all_year"];
const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];

interface ImagePayload {
  mimeType: string;
  data: string;
}

function requireUser(request: CallableRequest): string {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError("unauthenticated", "Faça login para usar este recurso.");
  }
  return uid;
}

function readImage(data: unknown): ImagePayload {
  const payload = data as Partial<ImagePayload> | null;
  if (
    !payload ||
    typeof payload.data !== "string" ||
    typeof payload.mimeType !== "string" ||
    !/^image\/(png|jpeg|webp)$/.test(payload.mimeType)
  ) {
    throw new HttpsError("invalid-argument", "Imagem inválida.");
  }
  if (payload.data.length === 0 || payload.data.length > MAX_BASE64_LENGTH) {
    throw new HttpsError("invalid-argument", "A imagem é grande demais.");
  }
  return { mimeType: payload.mimeType, data: payload.data };
}

/** Conta a chamada no dia (UTC) e recusa se o usuário passou do limite. */
async function consumeDailyQuota(uid: string): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  const ref = getFirestore().doc(`aiUsage/${uid}_${day}`);

  await getFirestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const count = (snap.get("count") as number | undefined) ?? 0;
    if (count >= DAILY_AI_LIMIT) {
      throw new HttpsError(
        "resource-exhausted",
        "Você atingiu o limite diário de análises por IA. Tente novamente amanhã.",
      );
    }
    tx.set(ref, { uid, day, count: FieldValue.increment(1) }, { merge: true });
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Identifica nome, categoria, cor, estilos e estação de uma peça a partir da foto.
 * Retorna null quando a IA não conseguir analisar; o app segue com o preenchimento manual.
 */
export const analyzeGarment = onCall(
  { secrets: [GEMINI_API_KEY], timeoutSeconds: 60, memory: "256MiB" },
  async (request) => {
    const uid = requireUser(request);
    const image = readImage(request.data);
    await consumeDailyQuota(uid);

    const body = JSON.stringify({
      contents: [
        {
          parts: [
            { inlineData: { mimeType: image.mimeType, data: image.data } },
            {
              text:
                "Analise esta peça de roupa, calçado ou acessório e retorne os atributos: " +
                'nome em português (curto e descritivo, ex: "Saia rosa floral") e os códigos ' +
                "exatos do schema para categoria, cor predominante, estilos (1 ou 2) e estação.",
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            category: { type: "STRING", enum: CATEGORIES },
            color: { type: "STRING", enum: COLORS },
            styles: { type: "ARRAY", items: { type: "STRING", enum: STYLES } },
            season: { type: "STRING", enum: SEASONS },
          },
          required: ["name", "category", "color", "styles", "season"],
        },
      },
    });

    for (const model of GEMINI_MODELS) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": GEMINI_API_KEY.value(),
            },
            body,
          },
        );

        if (response.status === 503 || response.status === 404 || response.status === 429) {
          logger.warn(`Modelo ${model} indisponível (${response.status}); tentando o próximo.`);
          await sleep(500);
          continue;
        }
        if (!response.ok) {
          logger.error(`Erro na Gemini (${model})`, response.status, await response.text());
          return null;
        }

        const json = (await response.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          logger.warn("Gemini retornou resposta vazia");
          return null;
        }

        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        // Confere os valores mesmo com schema, para o app nunca receber códigos desconhecidos.
        const styles = Array.isArray(parsed.styles)
          ? parsed.styles.filter((s): s is string => STYLES.includes(s as string)).slice(0, 2)
          : [];
        if (
          typeof parsed.name !== "string" ||
          !CATEGORIES.includes(parsed.category as string) ||
          !COLORS.includes(parsed.color as string) ||
          !SEASONS.includes(parsed.season as string)
        ) {
          logger.warn("Gemini retornou atributos fora do schema", parsed);
          return null;
        }

        return {
          name: parsed.name.trim().slice(0, 80),
          category: parsed.category,
          color: parsed.color,
          styles,
          season: parsed.season,
        };
      } catch (err) {
        logger.warn(`Falha no modelo ${model}`, err);
      }
    }

    return null;
  },
);

/**
 * Remove o fundo da foto da peça. Retorna { mimeType: "image/png", data } em base64,
 * ou null se o serviço falhar (o app então usa a foto original).
 */
export const removeGarmentBackground = onCall(
  { secrets: [POOF_API_KEY], timeoutSeconds: 60, memory: "512MiB" },
  async (request) => {
    const uid = requireUser(request);
    const image = readImage(request.data);
    await consumeDailyQuota(uid);

    try {
      const form = new FormData();
      form.append("image_file_b64", image.data);

      const response = await fetch("https://api.poof.bg/v1/remove", {
        method: "POST",
        headers: { "x-api-key": POOF_API_KEY.value() },
        body: form,
      });

      if (!response.ok) {
        logger.error("Erro na Poof", response.status, await response.text());
        return null;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      return { mimeType: "image/png", data: buffer.toString("base64") };
    } catch (err) {
      logger.error("Falha ao remover fundo", err);
      return null;
    }
  },
);
