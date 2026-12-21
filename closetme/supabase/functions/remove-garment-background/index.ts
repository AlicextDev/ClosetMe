// Remove o fundo da foto da peça (Poof). Responde { result: { mimeType, data } } com o
// PNG em base64, ou { result: null } se o serviço falhar (o app usa a foto original).
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import {
  consumeAiQuota,
  getAuthenticatedUser,
  HttpError,
  json,
  readImage,
  serve,
} from "../_shared/common.ts";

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
      return json({ result: null });
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    return json({ result: { mimeType: "image/png", data: encodeBase64(bytes) } });
  } catch (err) {
    console.error("Falha ao remover fundo", err);
    return json({ result: null });
  }
});
