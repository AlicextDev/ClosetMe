declare const process: { env: Record<string, string | undefined> };

import type {
  GarmentCategory,
  GarmentColor,
  GarmentSeason,
  GarmentStyle,
} from "@/types";

export interface DetectedGarmentAttributes {
  name: string;
  category: GarmentCategory;
  color: GarmentColor;
  styles: GarmentStyle[];
  season: GarmentSeason;
}

function extractBase64Payload(
  dataUri: string,
): { mimeType: string; data: string } | null {
  const match = dataUri.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function identifyGarmentFromImage(
  imageDataUri: string,
): Promise<DetectedGarmentAttributes | null> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey || apiKey === "sua_chave_gemini_aqui") {
    console.warn("[ClosetMe] EXPO_PUBLIC_GEMINI_API_KEY não carregada do .env");
    return null;
  }

  const payload = extractBase64Payload(imageDataUri);
  if (!payload) {
    console.warn("[ClosetMe] Imagem sem base64 válido para Gemini");
    return null;
  }

  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: payload.mimeType,
              data: payload.data,
            },
          },
          {
            text: 'Analise esta peça de roupa, calçado ou acessório e retorne os atributos em português no nome (curto e descritivo, ex: "Saia rosa floral") e os códigos exatos do schema para categoria, cor predominante, estilos (1 ou 2) e estação.',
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
          category: {
            type: "STRING",
            enum: ["top", "bottom", "one_piece", "shoes", "accessory"],
          },
          color: {
            type: "STRING",
            enum: ["black", "white", "gray", "blue", "green", "pink"],
          },
          styles: {
            type: "ARRAY",
            items: {
              type: "STRING",
              enum: ["casual", "elegant", "sporty", "minimalist", "creative"],
            },
          },
          season: {
            type: "STRING",
            enum: ["summer", "winter", "mid_season", "all_year"],
          },
        },
        required: ["name", "category", "color", "styles", "season"],
      },
    },
  });

  const modelsToTry = [
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
  ];

  for (const model of modelsToTry) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestBody,
        },
      );

      if (response.status === 503 || response.status === 404) {
        console.warn(
          `[ClosetMe] Modelo ${model} indisponível (${response.status}). Tentando próximo...`,
        );
        await sleep(500);
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(
          `[ClosetMe] Erro na Gemini API (${model}):`,
          response.status,
          errorText,
        );
        return null;
      }

      const json = await response.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        console.warn(
          "[ClosetMe] Gemini retornou resposta vazia:",
          JSON.stringify(json),
        );
        return null;
      }

      return JSON.parse(rawText) as DetectedGarmentAttributes;
    } catch (err) {
      console.warn(`[ClosetMe] Falha no modelo ${model}:`, err);
    }
  }

  return null;
}
