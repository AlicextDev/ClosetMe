import { OCCASIONS } from "@/constants";
import { supabase } from "../../../lib/supabase";
import type { GarmentStyle, Occasion, Outfit } from "../../../types";

export interface SaveOutfitInput {
  occasion: Occasion;
  style: GarmentStyle;
  garmentIds: string[];
  /** Ocasião personalizada; quando informada, substitui "occasion". */
  customOccasionId?: string;
}

/** Nome da ocasião de um look, seja padrão ou personalizada. */
export function getOutfitOccasionLabel(
  outfit: Pick<Outfit, "occasion" | "occasionName">,
): string {
  if (outfit.occasion === "custom") return outfit.occasionName || "Ocasião";
  return (
    OCCASIONS.find((o) => o.id === outfit.occasion)?.label || outfit.occasion
  );
}

export async function saveOutfit(
  _userId: string,
  data: SaveOutfitInput,
): Promise<string> {
  // Grava o look e suas peças numa única transação (função save_outfit no banco).
  const { data: id, error } = await supabase.rpc("save_outfit", {
    p_occasion: data.occasion,
    p_style: data.style,
    p_garment_ids: data.garmentIds,
    p_custom_occasion_id: data.customOccasionId,
  });
  if (error) throw error;
  return id;
}

export async function listSavedOutfits(userId: string): Promise<Outfit[]> {
  const { data, error } = await supabase
    .from("outfits")
    .select(
      "id, occasion, occasion_name, custom_occasion_id, style, created_at, outfit_garments(garment_id, position)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    occasion: row.occasion as Outfit["occasion"],
    occasionName: row.occasion_name ?? undefined,
    customOccasionId: row.custom_occasion_id ?? undefined,
    style: row.style as GarmentStyle,
    garmentIds: [...row.outfit_garments]
      .sort((a, b) => a.position - b.position)
      .map((item) => item.garment_id),
    createdAt: new Date(row.created_at).getTime(),
  }));
}

export async function deleteSavedOutfit(
  _userId: string,
  outfitId: string,
): Promise<void> {
  const { error } = await supabase.from("outfits").delete().eq("id", outfitId);
  if (error) throw error;
}
