// Provador virtual com IA (RF20–RF24): veste uma peça do usuário na foto dele.
// Usa o modelo aberto IDM-VTON, hospedado gratuitamente no Hugging Face
// (Space yisol/IDM-VTON; licença não comercial, adequada a portfólio).
//
// Privacidade (RNF14 / LGPD): exige consentimento registrado; a foto pessoal
// só passa por aqui e pelo serviço do provador, e não é guardada em lugar nenhum.
//
// Entrada: { person: { mimeType, data(base64) }, garmentId }
// Saída:   { result: { mimeType: "image/png", data(base64) } }
import { decode as decodePng, encode as encodePng } from "npm:fast-png@6";
import { decodeBase64, encodeBase64 } from "jsr:@std/encoding@1/base64";
import {
  getAuthenticatedUser,
  HttpError,
  json,
  serve,
} from "../_shared/common.ts";

const SPACE = "yisol/IDM-VTON";
/** Gerações por usuário por dia (a GPU gratuita do Hugging Face é limitada). */
const DAILY_TRY_ON_LIMIT = 5;
const MAX_BASE64_LENGTH = 6_000_000;
const TIMEOUT_MS = 120_000;
/** O modelo veste a parte de cima do corpo. */
const SUPPORTED_CATEGORIES = ["top"];

const CATEGORY_PROMPT: Record<string, string> = {
  top: "upper body garment",
};

serve(async (req) => {
  const { user, supabase } = await getAuthenticatedUser(req);

  let body: { person?: { mimeType?: unknown; data?: unknown }; garmentId?: unknown } | null = null;
  try {
    body = await req.json();
  } catch {
    // tratado abaixo
  }
  const person = body?.person;
  if (
    !person ||
    typeof person.data !== "string" ||
    typeof person.mimeType !== "string" ||
    !/^image\/(png|jpeg|webp)$/.test(person.mimeType) ||
    person.data.length === 0 ||
    person.data.length > MAX_BASE64_LENGTH
  ) {
    throw new HttpError(400, "Foto pessoal inválida.");
  }
  if (typeof body?.garmentId !== "string") {
    throw new HttpError(400, "Escolha uma peça para provar.");
  }

  // Consentimento explícito (RNF14).
  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("try_on_consent_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!prefs?.try_on_consent_at) {
    throw new HttpError(403, "Autorize o uso da sua imagem para usar o provador.");
  }

  // A peça precisa ser do usuário (RLS) e de um tipo que o modelo veste.
  const { data: garment } = await supabase
    .from("garments")
    .select("name, category, photo_path")
    .eq("id", body.garmentId)
    .maybeSingle();
  if (!garment) throw new HttpError(404, "Peça não encontrada.");
  if (!SUPPORTED_CATEGORIES.includes(garment.category)) {
    throw new HttpError(
      422,
      "O provador com IA veste peças de cima (blusas, camisas, casacos). Use o modo sem IA para as outras.",
    );
  }
  if (!garment.photo_path) {
    throw new HttpError(422, "Essa peça não tem foto. Adicione uma foto para provar.");
  }

  const { data: allowed, error: quotaError } = await supabase.rpc(
    "consume_try_on_quota",
    { p_limit: DAILY_TRY_ON_LIMIT },
  );
  if (quotaError) {
    console.error("Erro ao consumir cota do provador", quotaError);
    throw new HttpError(500, "Não foi possível verificar seu limite de uso.");
  }
  if (!allowed) {
    throw new HttpError(
      429,
      `Você já usou as ${DAILY_TRY_ON_LIMIT} provas com IA de hoje. Use o modo sem IA ou volte amanhã.`,
    );
  }

  const { data: photo, error: photoError } = await supabase.storage
    .from("garment-photos")
    .download(garment.photo_path);
  if (photoError || !photo) {
    console.error("Falha ao baixar foto da peça", photoError);
    throw new HttpError(500, "Não foi possível carregar a foto da peça.");
  }

  const garmentImage = onWhiteBackground(new Uint8Array(await photo.arrayBuffer()));
  const personBlob = new Blob([decodeBase64(person.data)], { type: person.mimeType });

  const resultPng = await withTimeout(
    runIdmVton(personBlob, garmentImage, garment.category),
    TIMEOUT_MS,
  );

  return json({ result: { mimeType: "image/png", data: encodeBase64(resultPng) } });
});

/**
 * As fotos das peças ficam sem fundo (PNG transparente); o modelo espera a peça
 * sobre fundo branco. Sem isso o fundo transparente vira preto.
 */
function onWhiteBackground(bytes: Uint8Array): Blob {
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  // JPEG não tem transparência: já serve como está.
  if (!isPng) return new Blob([new Uint8Array(bytes)], { type: "image/jpeg" });

  const png = decodePng(bytes);
  if (png.channels !== 4 && png.channels !== 2) {
    return new Blob([new Uint8Array(bytes)], { type: "image/png" });
  }

  // Mistura cada pixel com o branco conforme o alfa (JS puro, sem WebAssembly,
  // que o Edge Runtime não carrega de pacotes npm).
  const max = png.depth === 16 ? 65535 : 255;
  const src = png.data;
  const color = png.channels === 4 ? 3 : 1;
  const pixels = png.width * png.height;
  const out = new Uint8Array(pixels * 3);
  for (let i = 0; i < pixels; i++) {
    const base = i * png.channels;
    const alpha = src[base + color] / max;
    for (let c = 0; c < 3; c++) {
      const value = (src[base + (color === 3 ? c : 0)] / max) * 255;
      out[i * 3 + c] = Math.round(value * alpha + 255 * (1 - alpha));
    }
  }
  const encoded = encodePng({ width: png.width, height: png.height, data: out, channels: 3, depth: 8 });
  return new Blob([new Uint8Array(encoded)], { type: "image/png" });
}

async function runIdmVton(person: Blob, garment: Blob, category: string): Promise<Uint8Array> {
  const hfToken = Deno.env.get("HF_TOKEN");
  try {
    // Carregado só quando necessário: se falhar, vira um erro tratado (502)
    // em vez de derrubar a função inteira na inicialização.
    const { Client, handle_file } = await import("npm:@gradio/client@1");
    const client = await Client.connect(
      SPACE,
      hfToken ? { hf_token: hfToken as `hf_${string}` } : {},
    );
    const result = await client.predict("/tryon", [
      { background: handle_file(person), layers: [], composite: null },
      handle_file(garment),
      CATEGORY_PROMPT[category] ?? "garment",
      true, // máscara automática
      true, // recorte e redimensionamento automáticos
      30, // passos
      42, // semente
    ]);

    const output = (result.data as Array<{ url?: string }>)[0];
    if (!output?.url) throw new Error("Resposta sem imagem");

    const response = await fetch(output.url, {
      headers: hfToken ? { Authorization: `Bearer ${hfToken}` } : {},
    });
    if (!response.ok) throw new Error(`Download da imagem: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  } catch (err) {
    const message = errorMessage(err);
    console.error("Falha no IDM-VTON", message);
    if (/quota|exceeded|GPU/i.test(message)) {
      throw new HttpError(
        503,
        "O provador com IA atingiu o limite gratuito de hoje. Use o modo sem IA ou tente mais tarde.",
      );
    }
    throw new HttpError(
      502,
      "O serviço do provador não respondeu. Tente de novo em instantes ou use o modo sem IA.",
    );
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new HttpError(504, "O provador demorou demais para responder. Tente de novo."),
        ),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}
