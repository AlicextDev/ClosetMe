import { supabase } from "../../../lib/supabase";
import type { GarmentStyle, Occasion, Outfit } from "../../../types";

export async function saveOutfit(
  _userId: string,
  data: Omit<Outfit, "id" | "createdAt">,
): Promise<Outfit> {
  // Grava o look e suas peças numa única transação (função save_outfit no banco).
  const { data: id, error } = await supabase.rpc("save_outfit", {
    p_occasion: data.occasion,
    p_style: data.style,
    p_garment_ids: data.garmentIds,
  });
  if (error) throw error;

  return { ...data, id, createdAt: Date.now() };
}

export async function listSavedOutfits(userId: string): Promise<Outfit[]> {
  const { data, error } = await supabase
    .from("outfits")
    .select("id, occasion, style, created_at, outfit_garments(garment_id, position)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    occasion: row.occasion as Occasion,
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
