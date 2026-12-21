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
  color: GarmentColor;
  styles: GarmentStyle[];
  season: GarmentSeason;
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
  const result = data?.result;
  if (!result) return null;
  return { ...result, rotation: normalizeRotation(result.rotation) };
}
