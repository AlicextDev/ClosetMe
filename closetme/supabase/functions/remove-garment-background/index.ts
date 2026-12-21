// Prepara a foto da peça: remove o fundo (Poof) e melhora luz e nitidez
// (Cloudinary). Responde { result: { mimeType, data } } em base64, ou
// { result: null } se nenhuma das etapas funcionar (o app usa a foto original).
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { enhanceImage } from "../_shared/cloudinary.ts";
import {
  consumeAiQuota,
  getAuthenticatedUser,
  HttpError,
  type ImagePayload,
  json,
  readImage,
  serve,
} from "../_shared/common.ts";

async function removeBackground(
  image: ImagePayload,
  apiKey: string,
): Promise<ImagePayload | null> {
  try {
    const form = new FormData();
    form.append("image_file_b64", image.data);

    const response = await fetch("https://api.poof.bg/v1/remove", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: form,
    });

    if (!response.ok) {
      console.error("Erro na Poof", response.status, await response.text());
      return null;
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    return { mimeType: "image/png", data: encodeBase64(bytes) };
  } catch (err) {
    console.error("Falha ao remover fundo", err);
    return null;
  }
}

serve(async (req) => {
  const apiKey = Deno.env.get("POOF_API_KEY");
  if (!apiKey) {
    console.error("Segredo POOF_API_KEY não configurado");
    throw new HttpError(503, "Remoção de fundo indisponível no momento.");
  }

  // Ordem: login, imagem válida e só então a cota (imagem inválida não gasta cota).
  const { supabase } = await getAuthenticatedUser(req);
  const image = await readImage(req);
  await consumeAiQuota(supabase);

  // Sem fundo quando der; a melhoria de luz vale mesmo se a Poof falhar.
  const cutout = await removeBackground(image, apiKey);
  const enhanced = await enhanceImage(cutout ?? image);
  return json({ result: enhanced ?? cutout });
});
