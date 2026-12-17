import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
import type {
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentInput,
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
function toGarment(
  row: GarmentRow,
  photoUrls: Record<string, string>,
): Garment {
  return {
    id: row.id,
    name: row.name,
    category: row.category as GarmentCategory,
    color: row.color as GarmentColor,
    styles: row.styles as GarmentStyle[],
    season: row.season as GarmentSeason,
    size: row.size ?? undefined,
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
  data: GarmentInput,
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
      size: normalizeSize(data.size),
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

/** Lista todas as peças do usuário; busca e filtros são aplicados no app. */
export async function listGarments(userId: string): Promise<Garment[]> {
  const { data, error } = await supabase
    .from("garments")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return withPhotoUrls(data);
}

/**
 * Atualiza os atributos da peça (RF09).
 * photo: undefined mantém a foto atual, null remove a foto, e uma imagem nova
 * substitui a anterior.
 */
export async function updateGarment(
  userId: string,
  garment: Garment,
  data: GarmentInput,
  photo: ProcessedImage | null | undefined,
): Promise<Garment> {
  const oldPath = garment.photoPath ?? null;
  let newPath = oldPath;
  if (photo === null) newPath = null;
  if (photo) newPath = await uploadGarmentPhoto(userId, garment.id, photo);

  const { data: row, error } = await supabase
    .from("garments")
    .update({
      name: data.name,
      category: data.category,
      color: data.color,
      styles: data.styles,
      season: data.season,
      size: normalizeSize(data.size),
      photo_path: newPath,
    })
    .eq("user_id", userId)
    .eq("id", garment.id)
    .select()
    .single();

  if (error) {
    // Foto nova num caminho diferente do antigo ficaria órfã.
    if (newPath && newPath !== oldPath) {
      await deleteGarmentPhoto(newPath).catch(() => {});
    }
    throw error;
  }

  // A foto antiga sai do Storage se foi removida ou trocada por outro formato.
  if (oldPath && oldPath !== newPath) {
    await deleteGarmentPhoto(oldPath).catch((err) =>
      console.warn("[ClosetMe] Foto antiga não foi removida:", err),
    );
  }

  const [updated] = await withPhotoUrls([row]);
  return updated;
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
      console.warn(
        "[ClosetMe] Peça excluída, mas a foto não foi removida:",
        err,
      ),
    );
  }
}

function normalizeSize(size: string | undefined): string | null {
  const trimmed = size?.trim();
  return trimmed ? trimmed.slice(0, 10) : null;
}

/** Alternativa para ambientes sem crypto.randomUUID. */
function uuidV4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
