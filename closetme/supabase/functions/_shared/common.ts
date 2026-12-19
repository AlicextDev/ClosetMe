// Código compartilhado pelas Edge Functions do ClosetMe.
import { createClient } from "npm:@supabase/supabase-js@2";

/** Limite de chamadas de IA por usuário por dia (cada foto nova usa 2). */
export const DAILY_AI_LIMIT = 60;
/** ~6 MB de base64 ≈ 4,5 MB de imagem; o app envia fotos de ~800 px, bem menores. */
const MAX_BASE64_LENGTH = 6_000_000;
/** Corpo maior que isso é recusado antes de ser lido. */
const MAX_BODY_BYTES = MAX_BASE64_LENGTH + 1_000;

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export interface ImagePayload {
  mimeType: string;
  data: string;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Confere o usuário logado pelo token enviado pelo app. */
export async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    throw new HttpError(401, "Faça login para usar este recurso.");
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new HttpError(401, "Sessão inválida. Entre novamente.");
  }
  return { user: data.user, supabase };
}

/**
 * Consome 1 chamada da cota diária do usuário logado (cliente com o token
 * dele). A cota é contada no banco por public.consume_ai_quota().
 */
export async function consumeAiQuota(
  supabase: Awaited<ReturnType<typeof getAuthenticatedUser>>["supabase"],
): Promise<void> {
  const { data: allowed, error } = await supabase.rpc("consume_ai_quota", {
    p_limit: DAILY_AI_LIMIT,
  });
  if (error) {
    console.error("Erro ao consumir cota", error);
    throw new HttpError(500, "Não foi possível verificar seu limite de uso.");
  }
  if (!allowed) {
    throw new HttpError(
      429,
      "Você atingiu o limite diário de análises por IA. Tente novamente amanhã.",
    );
  }
}

/**
 * Lê a imagem enviada pelo app. Chame depois de conferir o login, para que
 * ninguém sem conta faça o servidor ler corpos grandes.
 */
export async function readImage(req: Request): Promise<ImagePayload> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    throw new HttpError(413, "A imagem é grande demais.");
  }
  let payload: Partial<ImagePayload> | null = null;
  try {
    payload = await req.json();
  } catch {
    // corpo inválido: tratado abaixo
  }
  if (
    !payload ||
    typeof payload.data !== "string" ||
    typeof payload.mimeType !== "string" ||
    !/^image\/(png|jpeg|webp)$/.test(payload.mimeType)
  ) {
    throw new HttpError(400, "Imagem inválida.");
  }
  if (payload.data.length === 0 || payload.data.length > MAX_BASE64_LENGTH) {
    throw new HttpError(400, "A imagem é grande demais.");
  }
  return { mimeType: payload.mimeType, data: payload.data };
}

/** Envolve o handler com CORS, aceita só POST e converte erros em respostas JSON. */
export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }
    if (req.method !== "POST") {
      return json({ error: "Método não permitido." }, 405);
    }
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message }, err.status);
      }
      console.error("Erro inesperado", err);
      return json({ error: "Erro inesperado. Tente novamente." }, 500);
    }
  });
}
