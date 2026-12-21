// Melhoria de luz e nitidez das fotos das peças (Cloudinary, plano grátis).
//
// Os efeitos "improve" (brilho, contraste e cor automáticos) e "sharpen"
// (nitidez) só ajustam a foto: não redesenham a peça, então cor e tecido
// continuam os reais. A foto fica no Cloudinary só durante o ajuste e é
// apagada em seguida; quem guarda a foto é o Storage do Supabase.
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import type { ImagePayload } from "./common.ts";

/** Ajustes aplicados na chegada da foto (incoming transformation). */
export const ENHANCE_TRANSFORMATION = "e_improve:indoor/e_sharpen:60";
const TEMP_FOLDER = "closetme-tmp";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function readConfig(): CloudinaryConfig | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/**
 * Assinatura das chamadas à API: SHA-1 dos parâmetros em ordem alfabética
 * ("a=1&b=2") seguidos do segredo. file, api_key e resource_type ficam de fora.
 */
export async function signParams(
  params: Record<string, string>,
  apiSecret: string,
): Promise<string> {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(toSign + apiSecret),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function signedForm(
  params: Record<string, string>,
  config: CloudinaryConfig,
): Promise<FormData> {
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append("api_key", config.apiKey);
  form.append("signature", await signParams(params, config.apiSecret));
  return form;
}

/**
 * Devolve a foto com luz e nitidez melhoradas, ou null se o Cloudinary não
 * estiver configurado ou falhar (aí o app segue com a foto sem ajuste).
 */
export async function enhanceImage(
  image: ImagePayload,
): Promise<ImagePayload | null> {
  const config = readConfig();
  if (!config) {
    console.warn("Cloudinary não configurado; foto segue sem ajuste de luz.");
    return null;
  }
  const base = `https://api.cloudinary.com/v1_1/${config.cloudName}/image`;
  const timestamp = String(Math.floor(Date.now() / 1000));

  let publicId: string | null = null;
  try {
    const params = {
      folder: TEMP_FOLDER,
      timestamp,
      transformation: ENHANCE_TRANSFORMATION,
    };
    const form = await signedForm(params, config);
    form.append("file", `data:${image.mimeType};base64,${image.data}`);

    const upload = await fetch(`${base}/upload`, { method: "POST", body: form });
    if (!upload.ok) {
      console.error("Erro no Cloudinary (envio)", upload.status, await upload.text());
      return null;
    }
    const uploaded = (await upload.json()) as {
      public_id?: string;
      secure_url?: string;
    };
    publicId = uploaded.public_id ?? null;
    if (!uploaded.secure_url) return null;

    const file = await fetch(uploaded.secure_url);
    if (!file.ok) {
      console.error("Erro no Cloudinary (download)", file.status);
      return null;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = file.headers.get("content-type") ?? "";
    const mimeType = /^image\/(png|jpeg|webp)$/.test(type) ? type : image.mimeType;
    return { mimeType, data: encodeBase64(bytes) };
  } catch (err) {
    console.error("Falha ao melhorar a foto no Cloudinary", err);
    return null;
  } finally {
    if (publicId) await destroy(publicId, config);
  }
}

/** Apaga a cópia temporária. Uma falha aqui não atrapalha o app. */
async function destroy(publicId: string, config: CloudinaryConfig) {
  try {
    const params = {
      public_id: publicId,
      timestamp: String(Math.floor(Date.now() / 1000)),
    };
    const form = await signedForm(params, config);
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
      { method: "POST", body: form },
    );
    if (!res.ok) console.warn("Cloudinary: não apagou a cópia", publicId, res.status);
  } catch (err) {
    console.warn("Cloudinary: falha ao apagar a cópia", publicId, err);
  }
}
