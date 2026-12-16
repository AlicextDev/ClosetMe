import { functions } from "@/lib/firebase";
import type {
  GarmentCategory,
  GarmentColor,
  GarmentSeason,
  GarmentStyle,
} from "@/types";
import { httpsCallable } from "firebase/functions";

export interface DetectedGarmentAttributes {
  name: string;
  category: GarmentCategory;
  color: GarmentColor;
  styles: GarmentStyle[];
  season: GarmentSeason;
}

export interface ImagePayload {
  mimeType: string;
  /** Conteúdo da imagem em base64, sem o prefixo "data:...;base64,". */
  data: string;
}

const analyzeGarment = httpsCallable<
  ImagePayload,
  DetectedGarmentAttributes | null
>(functions, "analyzeGarment");

/**
 * Pede à Cloud Function `analyzeGarment` (Gemini no servidor) os atributos da peça.
 * Retorna null se a análise falhar; o usuário segue preenchendo manualmente.
 */
export async function identifyGarmentFromImage(
  image: ImagePayload,
): Promise<DetectedGarmentAttributes | null> {
  try {
    const result = await analyzeGarment(image);
    return result.data;
  } catch (err) {
    console.warn("[ClosetMe] Falha ao analisar a peça com IA:", err);
    return null;
  }
}
