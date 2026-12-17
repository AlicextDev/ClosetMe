// Exclui a conta do usuário logado e todos os dados dele (RF28 / LGPD).
// Exige a senha atual (UC28). Ordem: confere a senha, apaga as imagens do
// Storage e, por fim, o usuário; peças, looks, preferências, ocasiões e cota
// saem em cascata no banco (on delete cascade).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  getAuthenticatedUser,
  HttpError,
  json,
  serve,
} from "../_shared/common.ts";

/** Buckets onde cada usuário guarda arquivos na pasta "<user_id>/". */
const USER_BUCKETS = ["garment-photos"];

serve(async (req) => {
  const { user } = await getAuthenticatedUser(req);

  let password: unknown = null;
  try {
    ({ password } = await req.json());
  } catch {
    // corpo inválido: tratado abaixo
  }
  if (typeof password !== "string" || password.length === 0) {
    throw new HttpError(400, "Informe sua senha para confirmar.");
  }
  if (!user.email) {
    throw new HttpError(400, "Conta sem e-mail; não é possível confirmar a senha.");
  }

  // Confere a senha com um cliente separado, sem guardar sessão.
  const verifier = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: check, error: signInError } = await verifier.auth
    .signInWithPassword({ email: user.email, password });
  if (signInError || check.user?.id !== user.id) {
    throw new HttpError(403, "Senha incorreta. Sua conta foi mantida.");
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  for (const bucket of USER_BUCKETS) {
    await removeUserFolder(admin, bucket, user.id);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    console.error("Falha ao excluir usuário", deleteError);
    throw new HttpError(500, "Não foi possível excluir a conta. Tente novamente.");
  }

  return json({ deleted: true });
});

/** Apaga todos os arquivos da pasta do usuário, em lotes de 100. */
async function removeUserFolder(
  // deno-lint-ignore no-explicit-any
  admin: SupabaseClient<any, any, any>,
  bucket: string,
  userId: string,
) {
  for (let round = 0; round < 100; round++) {
    const { data: files, error } = await admin.storage
      .from(bucket)
      .list(userId, { limit: 100 });
    if (error) {
      console.error(`Falha ao listar ${bucket}/${userId}`, error);
      throw new HttpError(500, "Não foi possível apagar suas imagens. Tente novamente.");
    }
    if (!files || files.length === 0) return;

    const { error: removeError } = await admin.storage
      .from(bucket)
      .remove(files.map((f) => `${userId}/${f.name}`));
    if (removeError) {
      console.error(`Falha ao apagar ${bucket}/${userId}`, removeError);
      throw new HttpError(500, "Não foi possível apagar suas imagens. Tente novamente.");
    }
  }
}
