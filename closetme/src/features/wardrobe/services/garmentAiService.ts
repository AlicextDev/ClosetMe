import { invokeWithRetry } from "@/lib/functions";
import type {
  GarmentCategory,
  GarmentColor,
  GarmentSeason,
  GarmentStyle,
} from "@/types";
import { normalizeRotation, type PhotoRotation } from "../utils/photoRotation";

export interface DetectedGarmentAttributes {
  name: string;
  category: GarmentCategory;
  /** Uma ou duas cores, a predominante primeiro. */
  colors: GarmentColor[];
  styles: GarmentStyle[];
  seasons: GarmentSeason[];
  /** Giro (sentido horário) que deixa a peça em pé. */
  rotation: PhotoRotation;
}

export interface ImagePayload {
  mimeType: string;
  /** Conteúdo da imagem em base64, sem o prefixo "data:...;base64,". */
  data: string;
}

/**
 * Pede à Edge Function `analyze-garment` (Gemini no servidor) os atributos da peça.
 * Retorna null se a análise falhar; o usuário segue preenchendo manualmente.
 */
export async function identifyGarmentFromImage(
  image: ImagePayload,
): Promise<DetectedGarmentAttributes | null> {
  const { data, error } = await invokeWithRetry<{
    result: DetectedGarmentAttributes | null;
  }>("analyze-garment", { ...image });

  if (error) {
    console.warn("[ClosetMe] Falha ao analisar a peça com IA:", error);
    return null;
  }
  const result = data?.result as
    | (DetectedGarmentAttributes & {
        color?: GarmentColor;
        season?: GarmentSeason;
      })
    | null
    | undefined;
  if (!result) return null;
  // Aceita também a resposta antiga (color/season), caso a função no
  // servidor ainda não tenha sido publicada de novo.
  const colors = Array.isArray(result.colors)
    ? result.colors
    : result.color
      ? [result.color]
      : [];
  const seasons = Array.isArray(result.seasons)
    ? result.seasons
    : result.season
      ? [result.season]
      : [];
  return {
    name: result.name,
    category: result.category,
    styles: result.styles ?? [],
    colors: colors.slice(0, 3),
    seasons,
    rotation: normalizeRotation(result.rotation),
  };
}
