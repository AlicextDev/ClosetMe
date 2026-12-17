import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
import type {
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentSeason,
  GarmentStyle,
} from "@/types";
import {
  deleteGarmentPhoto,
  getPhotoUrls,
  uploadGarmentPhoto,
  type ProcessedImage,
} from "./imageService";

type GarmentRow = Database["public"]["Tables"]["garments"]["Row"];

/** Converte a linha do banco (snake_case) para o tipo usado no app. */
function toGarment(row: GarmentRow, photoUrls: Record<string, string>): Garment {
  return {
    id: row.id,
    name: row.name,
    category: row.category as GarmentCategory,
    color: row.color as GarmentColor,
    styles: row.styles as GarmentStyle[],
    season: row.season as GarmentSeason,
    photoUrl: row.photo_path ? (photoUrls[row.photo_path] ?? "") : "",
    photoPath: row.photo_path ?? undefined,
    createdAt: new Date(row.created_at).getTime(),
  };
}

async function withPhotoUrls(rows: GarmentRow[]): Promise<Garment[]> {
  const paths = rows
    .map((r) => r.photo_path)
    .filter((p): p is string => Boolean(p));
  const urls = await getPhotoUrls(paths);
  return rows.map((row) => toGarment(row, urls));
}

export async function createGarment(
  userId: string,
  data: Omit<Garment, "id" | "createdAt" | "photoUrl" | "photoPath">,
  image: ProcessedImage | null,
): Promise<Garment> {
  // O id é gerado aqui para a foto já ir para o caminho definitivo.
  const id = globalThis.crypto?.randomUUID?.() ?? uuidV4();
  const photoPath = image ? await uploadGarmentPhoto(userId, id, image) : null;

  const { data: row, error } = await supabase
    .from("garments")
    .insert({
      id,
      user_id: userId,
      name: data.name,
      category: data.category,
      color: data.color,
      styles: data.styles,
      season: data.season,
      photo_path: photoPath,
    })
    .select()
    .single();

  if (error) {
    // Não deixa foto órfã no Storage se a peça não foi gravada.
    if (photoPath) await deleteGarmentPhoto(photoPath).catch(() => {});
    throw error;
  }

  const [garment] = await withPhotoUrls([row]);
  return garment;
}

export async function listGarments(
  userId: string,
  categoryFilter?: GarmentCategory | "all",
): Promise<Garment[]> {
  let query = supabase
    .from("garments")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (categoryFilter && categoryFilter !== "all") {
    query = query.eq("category", categoryFilter);
  }

  const { data, error } = await query;
  if (error) throw error;
  return withPhotoUrls(data);
}

export async function getGarmentById(
  userId: string,
  garmentId: string,
): Promise<Garment | null> {
  const { data, error } = await supabase
    .from("garments")
    .select("*")
    .eq("user_id", userId)
    .eq("id", garmentId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const [garment] = await withPhotoUrls([data]);
  return garment;
}

/** Prévia do efeito da exclusão nos looks salvos (calculada no banco). */
export async function checkGarmentDeletionImpact(
  _userId: string,
  garmentId: string,
): Promise<{
  affectedCount: number;
  updatedCount: number;
  deletedCount: number;
}> {
  const { data, error } = await supabase.rpc("garment_deletion_impact", {
    p_garment_id: garmentId,
  });
  if (error) throw error;

  const impact = data?.[0];
  return {
    affectedCount: impact?.affected_count ?? 0,
    updatedCount: impact?.updated_count ?? 0,
    deletedCount: impact?.deleted_count ?? 0,
  };
}

/**
 * Exclui a peça numa única transação no banco: looks que ficariam incompletos
 * são apagados e os demais perdem a peça (RNF10). Depois remove a foto.
 */
export async function deleteGarmentWithCascade(
  _userId: string,
  garmentId: string,
): Promise<void> {
  const { data: photoPath, error } = await supabase.rpc("delete_garment", {
    p_garment_id: garmentId,
  });
  if (error) throw error;

  if (photoPath) {
    await deleteGarmentPhoto(photoPath).catch((err) =>
      console.warn("[ClosetMe] Peça excluída, mas a foto não foi removida:", err),
    );
  }
}

/** Alternativa para ambientes sem crypto.randomUUID. */
function uuidV4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
