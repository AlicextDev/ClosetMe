import { supabase } from "@/lib/supabase";
import type { CustomOccasion, GarmentStyle } from "@/types";

type Row = {
  id: string;
  name: string;
  styles: string[];
  created_at: string;
};

function toOccasion(row: Row): CustomOccasion {
  return {
    id: row.id,
    name: row.name,
    styles: row.styles as GarmentStyle[],
    createdAt: new Date(row.created_at).getTime(),
  };
}

/** Traduz os erros do banco para mensagens claras (RNF05). */
function friendlyError(error: { code?: string; message: string }): Error {
  if (error.code === "23505") {
    return new Error("Você já tem uma ocasião com esse nome.");
  }
  if (error.message.includes("Limite de 20")) {
    return new Error("Você chegou ao limite de 20 ocasiões personalizadas.");
  }
  return new Error("Não foi possível salvar a ocasião. Tente novamente.");
}

export async function listCustomOccasions(
  userId: string,
): Promise<CustomOccasion[]> {
  const { data, error } = await supabase
    .from("custom_occasions")
    .select("id, name, styles, created_at")
    .eq("user_id", userId)
    .order("name");
  if (error) throw error;
  return data.map(toOccasion);
}

export async function createCustomOccasion(
  userId: string,
  name: string,
  styles: GarmentStyle[],
): Promise<CustomOccasion> {
  const { data, error } = await supabase
    .from("custom_occasions")
    .insert({ user_id: userId, name: name.trim(), styles })
    .select("id, name, styles, created_at")
    .single();
  if (error) throw friendlyError(error);
  return toOccasion(data);
}

export async function updateCustomOccasion(
  userId: string,
  id: string,
  name: string,
  styles: GarmentStyle[],
): Promise<CustomOccasion> {
  const { data, error } = await supabase
    .from("custom_occasions")
    .update({ name: name.trim(), styles })
    .eq("user_id", userId)
    .eq("id", id)
    .select("id, name, styles, created_at")
    .single();
  if (error) throw friendlyError(error);
  return toOccasion(data);
}

/** Apaga a ocasião; looks salvos com ela continuam, com o nome guardado. */
export async function deleteCustomOccasion(
  userId: string,
  id: string,
): Promise<void> {
  const { error } = await supabase
    .from("custom_occasions")
    .delete()
    .eq("user_id", userId)
    .eq("id", id);
  if (error) throw error;
}
