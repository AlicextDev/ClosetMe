import { invokeFunction } from "@/lib/functions";
import { supabase } from "@/lib/supabase";

/**
 * Exclui a conta e todos os dados (RF28). A senha é conferida no servidor
 * (Edge Function delete-account), que também apaga as imagens.
 */
export async function deleteAccount(password: string): Promise<void> {
  await invokeFunction(
    "delete-account",
    { password },
    "Não foi possível excluir a conta. Tente novamente.",
  );

  // A conta não existe mais; limpa a sessão guardada no aparelho.
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
}
