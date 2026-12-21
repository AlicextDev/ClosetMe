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
/**
 * Em que borda da foto está o topo da peça (gola, cós...) e o giro no sentido
 * horário que o leva para cima. Perguntar o lado é mais confiável do que pedir
 * os graus: o modelo só precisa localizar algo que está vendo.
 */
const ROTATION_BY_TOP_EDGE: Record<string, number> = {
  up: 0,
  left: 90,
  down: 180,
  right: 270,
};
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
              "exatos do schema para categoria, cores (1 ou 2, a predominante primeiro), estilos (1 ou 2) " +
              "e estações (as que combinam com a peça; use só \"all_year\" se servir o ano todo). " +
              "A foto pode ter sido tirada com a peça no chão e o celular em qualquer posição: " +
              "não suponha que ela está em pé. Primeiro, em topEvidence, descreva em uma frase " +
              "onde estão, na foto, as partes que mostram o topo da peça. Partes de cima e peças " +
              "inteiras: gola, alças e ombros. Partes de baixo: cós, passantes de cinto, botão, " +
              "zíper e etiqueta interna ficam no topo; a barra fica embaixo, mesmo que a barra " +
              "seja mais larga ou mais reta que o cós. Calçados: a abertura do pé fica no topo e a " +
              "sola embaixo. Depois, em topEdge, diga para qual borda da foto esse topo aponta: " +
              "up (cima), down (baixo), left (esquerda) ou right (direita). " +
              "Se não der para saber (ex.: cinto), use up.",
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
          colors: { type: "ARRAY", items: { type: "STRING", enum: COLORS } },
          styles: { type: "ARRAY", items: { type: "STRING", enum: STYLES } },
          seasons: { type: "ARRAY", items: { type: "STRING", enum: SEASONS } },
          topEvidence: { type: "STRING" },
          topEdge: { type: "STRING", enum: Object.keys(ROTATION_BY_TOP_EDGE) },
        },
        required: [
          "name", "category", "colors", "styles", "seasons", "topEvidence", "topEdge",
        ],
        // A evidência vem antes da resposta: o modelo olha a peça e só então decide.
        propertyOrdering: [
          "name", "category", "colors", "styles", "seasons", "topEvidence", "topEdge",
        ],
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
      const pick = (value: unknown, allowed: string[], max: number) =>
        Array.isArray(value)
          ? [...new Set(value.filter((v) => allowed.includes(v as string)))].slice(0, max)
          : [];
      const styles = pick(parsed.styles, STYLES, 2);
      const colors = pick(parsed.colors, COLORS, 2);
      let seasons = pick(parsed.seasons, SEASONS, 3);
      // "Todo ano" vale para todas as estações e fica sozinha (regra do banco).
      if (seasons.includes("all_year")) seasons = ["all_year"];
      if (
        typeof parsed.name !== "string" ||
        !CATEGORIES.includes(parsed.category as string) ||
        colors.length === 0 ||
        seasons.length === 0
      ) {
        console.warn("Gemini retornou atributos fora do schema", parsed);
        return json({ result: null });
      }

      return json({
        result: {
          name: parsed.name.trim().slice(0, 80),
          category: parsed.category,
          colors,
          styles,
          seasons,
          // Lado desconhecido vira 0: melhor não girar do que girar errado.
          rotation: ROTATION_BY_TOP_EDGE[String(parsed.topEdge)] ?? 0,
        },
      });
    } catch (err) {
      console.warn(`Falha no modelo ${model}`, err);
    }
  }

  return json({ result: null });
});
