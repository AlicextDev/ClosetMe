import { supabase } from "@/lib/supabase";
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
  const { data, error } = await supabase.functions.invoke<{
    result: DetectedGarmentAttributes | null;
  }>("analyze-garment", { body: image });

  if (error) {
    console.warn("[ClosetMe] Falha ao analisar a peça com IA:", error);
    return null;
  }
  return data?.result ?? null;
}
