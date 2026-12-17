import { supabase } from "@/lib/supabase";
import { FunctionsHttpError } from "@supabase/supabase-js";

/**
 * Exclui a conta e todos os dados (RF28). A senha é conferida no servidor
 * (Edge Function delete-account), que também apaga as imagens.
 */
export async function deleteAccount(password: string): Promise<void> {
  const { error } = await supabase.functions.invoke("delete-account", {
    body: { password },
  });

  if (error) {
    let message = "Não foi possível excluir a conta. Tente novamente.";
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      if (typeof body?.error === "string") message = body.error;
    }
    throw new Error(message);
  }

  // A conta não existe mais; limpa a sessão guardada no aparelho.
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
}
