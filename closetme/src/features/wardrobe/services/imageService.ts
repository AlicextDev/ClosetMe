import { SignedUrlCache } from "@/lib/photoCache";
import { invokeWithRetry } from "@/lib/functions";
import { GARMENT_PHOTOS_BUCKET, supabase } from "@/lib/supabase";
import { decode, encode } from "base64-arraybuffer";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { showAlert } from "@/lib/alert";
import type { ImagePayload } from "./garmentAiService";

/** Foto pronta para exibir, analisar com IA e enviar ao Storage. */
export interface ProcessedImage {
  /** Arquivo local (ou blob/data URI na web) para pré-visualização. */
  uri: string;
  /** Mesma imagem em base64, para as Edge Functions e o upload. */
  payload: ImagePayload;
}

/** Validade das URLs assinadas das fotos (o bucket é privado). */
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** URLs já geradas são reaproveitadas até faltarem 10 minutos para vencer. */
const signedUrls = new SignedUrlCache(
  SIGNED_URL_TTL_SECONDS * 1000,
  10 * 60 * 1000,
);

async function removeBackground(image: ImagePayload): Promise<string | null> {
  const { data, error } = await invokeWithRetry<{
    result: ImagePayload | null;
  }>("remove-garment-background", { ...image });

  if (error || !data?.result) {
    if (error) console.warn("[ClosetMe] Falha ao remover o fundo da foto:", error);
    return null;
  }
  return `data:${data.result.mimeType};base64,${data.result.data}`;
}

/** Largura da foto enviada ao servidor (remoção de fundo e luz). */
const UPLOAD_WIDTH = 1200;
/** Largura final da peça já sem fundo: nítida mesmo em tela cheia. */
const GARMENT_WIDTH = 900;

/**
 * Redimensiona a foto e manda à Edge Function, que tira o fundo e melhora
 * luz e nitidez. Se ela falhar, usa a foto redimensionada.
 */
export async function processGarmentImage(
  rawUri: string,
): Promise<ProcessedImage> {
  const resized = await ImageManipulator.manipulateAsync(
    rawUri,
    [{ resize: { width: UPLOAD_WIDTH } }],
    {
      compress: 0.85,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  if (!resized.base64) {
    throw new Error("Não foi possível ler a imagem selecionada.");
  }

  const jpegPayload: ImagePayload = {
    mimeType: "image/jpeg",
    data: resized.base64,
  };

  const cutoutDataUri = await removeBackground(jpegPayload);
  if (cutoutDataUri) {
    const cutout = await ImageManipulator.manipulateAsync(
      cutoutDataUri,
      [{ resize: { width: GARMENT_WIDTH } }],
      { format: ImageManipulator.SaveFormat.PNG, base64: true },
    );
    if (cutout.base64) {
      return {
        uri: cutout.uri,
        payload: { mimeType: "image/png", data: cutout.base64 },
      };
    }
  }

  return { uri: resized.uri, payload: jpegPayload };
}

/** Baixa a foto já salva de uma peça, para poder girá-la na edição. */
export async function loadSavedPhoto(url: string): Promise<ProcessedImage> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Falha ao baixar a foto (${response.status})`);
  }
  const mimeType = response.headers.get("content-type")?.includes("png")
    ? "image/png"
    : "image/jpeg";
  const data = encode(await response.arrayBuffer());
  return {
    uri: `data:${mimeType};base64,${data}`,
    payload: { mimeType, data },
  };
}

/**
 * Gira a foto (sentido horário) para a peça ficar em pé. Mantém o formato:
 * PNG continua com o fundo transparente.
 */
export async function rotateProcessedImage(
  image: ProcessedImage,
  degrees: number,
): Promise<ProcessedImage> {
  if (!degrees) return image;
  const isPng = image.payload.mimeType === "image/png";
  const rotated = await ImageManipulator.manipulateAsync(
    image.uri,
    [{ rotate: degrees }],
    {
      format: isPng
        ? ImageManipulator.SaveFormat.PNG
        : ImageManipulator.SaveFormat.JPEG,
      compress: isPng ? 1 : 0.85,
      base64: true,
    },
  );
  if (!rotated.base64) return image;
  return {
    uri: rotated.uri,
    payload: { mimeType: image.payload.mimeType, data: rotated.base64 },
  };
}

/**
 * Envia a foto da peça ao bucket privado, na pasta do usuário.
 * Retorna o caminho do arquivo, que fica salvo na peça.
 */
export async function uploadGarmentPhoto(
  userId: string,
  garmentId: string,
  image: ProcessedImage,
): Promise<string> {
  const ext = image.payload.mimeType === "image/png" ? "png" : "jpg";
  // Cada foto nova ganha um caminho novo: o cache de imagens usa o caminho
  // como chave, então trocar a foto nunca mostra a versão antiga.
  const version = Date.now().toString(36);
  const photoPath = `${userId}/${garmentId}-${version}.${ext}`;

  // No React Native, o upload confiável é por ArrayBuffer (não por Blob).
  const { error } = await supabase.storage
    .from(GARMENT_PHOTOS_BUCKET)
    .upload(photoPath, decode(image.payload.data), {
      contentType: image.payload.mimeType,
      upsert: true,
    });
  if (error) throw error;

  return photoPath;
}

/**
 * URLs temporárias para exibir as fotos (o bucket é privado). Só pede ao
 * Storage as que ainda não estão em cache.
 */
export async function getPhotoUrls(
  paths: string[],
): Promise<Record<string, string>> {
  const { urls, missing } = signedUrls.lookup(paths);
  if (missing.length === 0) return urls;

  const { data, error } = await supabase.storage
    .from(GARMENT_PHOTOS_BUCKET)
    .createSignedUrls(missing, SIGNED_URL_TTL_SECONDS);
  if (error) {
    console.warn("[ClosetMe] Não foi possível carregar as fotos:", error);
    return urls;
  }

  const fresh: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) fresh[item.path] = item.signedUrl;
  }
  signedUrls.store(fresh);
  return { ...urls, ...fresh };
}

/** Esquece as URLs geradas (ao sair da conta). */
export function clearPhotoUrls(): void {
  signedUrls.clear();
}

/** Remove a foto do Storage. */
export async function deleteGarmentPhoto(photoPath: string): Promise<void> {
  signedUrls.forget(photoPath);
  const { error } = await supabase.storage
    .from(GARMENT_PHOTOS_BUCKET)
    .remove([photoPath]);
  if (error) throw error;
}

/** Opções de recorte: peças usam quadrado; o provador usa retrato (3:4). */
export interface PickImageOptions {
  /**
   * Abre a tela de recorte. Desligado nas peças: no iPhone o recorte é sempre
   * quadrado e cortava camisetas e calças. A remoção de fundo já isola a peça.
   */
  crop?: boolean;
  aspect?: [number, number];
  /** Complemento da mensagem de permissão, ex.: "a imagem da peça". */
  subject?: string;
}

export async function pickImageFromGallery(
  options: PickImageOptions = {},
): Promise<string | null> {
  const {
    crop = false,
    aspect = [1, 1],
    subject = "a imagem da peça",
  } = options;
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (status !== "granted") {
    showAlert(
      "Permissão necessária",
      `Precisamos de acesso às suas fotos para você escolher ${subject}.`,
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: crop,
    aspect,
    quality: 1,
  });

  if (!result.canceled && result.assets[0]?.uri) {
    return result.assets[0].uri;
  }

  return null;
}

export async function takePhotoWithCamera(
  options: PickImageOptions = {},
): Promise<string | null> {
  const {
    crop = false,
    aspect = [1, 1],
    subject = "a imagem da peça",
  } = options;
  const { status } = await ImagePicker.requestCameraPermissionsAsync();

  if (status !== "granted") {
    showAlert(
      "Permissão necessária",
      `Precisamos de acesso à sua câmera para você fotografar ${subject}.`,
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: crop,
    aspect,
    quality: 1,
  });

  if (!result.canceled && result.assets[0]?.uri) {
    return result.assets[0].uri;
  }

  return null;
}
