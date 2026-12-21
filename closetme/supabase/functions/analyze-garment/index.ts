// Identifica nome, categoria, cor, estilos e estação de uma peça a partir da foto (Gemini),
// e quantos graus girar a foto para a peça ficar em pé.
// Responde { result: {...} } ou { result: null } quando a IA não conseguir analisar;
// nesse caso o app segue com o preenchimento manual.
import {
  consumeAiQuota,
  getAuthenticatedUser,
  HttpError,
  json,
  readImage,
  serve,
} from "../_shared/common.ts";

const CATEGORIES = ["top", "bottom", "one_piece", "shoes", "accessory"];
const COLORS = [
  "black", "white", "gray", "beige", "brown", "red", "orange",
  "yellow", "green", "blue", "purple", "pink",
];
const STYLES = ["casual", "elegant", "sporty", "minimalist", "creative"];
const SEASONS = ["summer", "winter", "mid_season", "all_year"];
/** Giro no sentido horário que deixa a peça em pé. */
const ROTATIONS = ["0", "90", "180", "270"];
const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

serve(async (req) => {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    console.error("Segredo GEMINI_API_KEY não configurado");
    throw new HttpError(503, "Análise por IA indisponível no momento.");
  }

  // Ordem: login, imagem válida e só então a cota (imagem inválida não gasta cota).
  const { supabase } = await getAuthenticatedUser(req);
  const image = await readImage(req);
  await consumeAiQuota(supabase);

  const body = JSON.stringify({
    contents: [
      {
        parts: [
          { inlineData: { mimeType: image.mimeType, data: image.data } },
          {
            text:
              "Analise esta peça de roupa, calçado ou acessório e retorne os atributos: " +
              'nome em português (curto e descritivo, ex: "Saia rosa floral") e os códigos ' +
              "exatos do schema para categoria, cor predominante, estilos (1 ou 2) e estação. " +
              "A foto pode ter sido tirada com a peça no chão e o celular em qualquer posição. " +
              "Em rotation, diga quantos graus girar a foto no sentido horário para a peça " +
              "ficar em pé, como vestida por alguém de pé: gola ou alças para cima nas peças " +
              "de cima e inteiras, cintura para cima nas de baixo, sola para baixo nos calçados. " +
              'Se já estiver em pé, ou se não der para saber (ex.: cinto, bolsa), responda "0".',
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
          rotation: { type: "STRING", enum: ROTATIONS },
        },
        required: ["name", "category", "color", "styles", "season", "rotation"],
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
            "x-goog-api-key": apiKey,
          },
          body,
        },
      );

      if ([404, 429, 503].includes(response.status)) {
        console.warn(`Modelo ${model} indisponível (${response.status}); tentando o próximo.`);
        await sleep(500);
        continue;
      }
      if (!response.ok) {
        console.error(`Erro na Gemini (${model})`, response.status, await response.text());
        return json({ result: null });
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        console.warn("Gemini retornou resposta vazia");
        return json({ result: null });
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      // Confere os valores mesmo com schema, para o app nunca receber códigos desconhecidos.
      const styles = Array.isArray(parsed.styles)
        ? parsed.styles.filter((s) => STYLES.includes(s as string)).slice(0, 2)
        : [];
      if (
        typeof parsed.name !== "string" ||
        !CATEGORIES.includes(parsed.category as string) ||
        !COLORS.includes(parsed.color as string) ||
        !SEASONS.includes(parsed.season as string)
      ) {
        console.warn("Gemini retornou atributos fora do schema", parsed);
        return json({ result: null });
      }

      return json({
        result: {
          name: parsed.name.trim().slice(0, 80),
          category: parsed.category,
          color: parsed.color,
          styles,
          season: parsed.season,
          // Giro desconhecido vira 0: melhor não girar do que girar errado.
          rotation: ROTATIONS.includes(String(parsed.rotation))
            ? Number(parsed.rotation)
            : 0,
        },
      });
    } catch (err) {
      console.warn(`Falha no modelo ${model}`, err);
    }
  }

  return json({ result: null });
});
