import { invokeFunction } from "@/lib/functions";
import { supabase } from "@/lib/supabase";
import type { ImagePayload } from "@/features/wardrobe/services/garmentAiService";
import * as ImageManipulator from "expo-image-manipulator";

/** Categorias que o provador com IA (IDM-VTON) consegue vestir. */
export const AI_TRY_ON_CATEGORIES = ["top"] as const;

/** Quando o usuário autorizou o uso da imagem (RNF14); null se não autorizou. */
export async function getTryOnConsent(userId: string): Promise<Date | null> {
  const { data, error } = await supabase
    .from("user_preferences")
    .select("try_on_consent_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.try_on_consent_at ? new Date(data.try_on_consent_at) : null;
}

/** Registra ou revoga o consentimento de uso da imagem pessoal. */
export async function setTryOnConsent(
  userId: string,
  granted: boolean,
): Promise<void> {
  const { error } = await supabase.from("user_preferences").upsert({
    user_id: userId,
    try_on_consent_at: granted ? new Date().toISOString() : null,
  });
  if (error) throw error;
}

/** Foto pessoal em retrato, reduzida para envio (o modelo usa 768x1024). */
export async function preparePersonPhoto(
  rawUri: string,
): Promise<{ uri: string; payload: ImagePayload }> {
  const resized = await ImageManipulator.manipulateAsync(
    rawUri,
    [{ resize: { width: 768 } }],
    {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );
  if (!resized.base64) throw new Error("Não foi possível ler a foto.");
  return {
    uri: resized.uri,
    payload: { mimeType: "image/jpeg", data: resized.base64 },
  };
}

/**
 * Gera a imagem do usuário vestindo a peça (RF23). Leva cerca de 30 s.
 * Retorna um data URI pronto para exibir. Nada é guardado no servidor.
 */
export async function runAiTryOn(
  person: ImagePayload,
  garmentId: string,
): Promise<string> {
  const data = await invokeFunction<{
    result: { mimeType: string; data: string };
  }>(
    "virtual-try-on",
    { person, garmentId },
    "Não foi possível gerar o provador. Tente de novo ou use o modo sem IA.",
  );
  return `data:${data.result.mimeType};base64,${data.result.data}`;
}
