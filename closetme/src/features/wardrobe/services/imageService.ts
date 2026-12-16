import { functions, storage } from "@/lib/firebase";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { httpsCallable } from "firebase/functions";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { Alert } from "react-native";
import type { ImagePayload } from "./garmentAiService";

/** Foto pronta para exibir, analisar com IA e enviar ao Storage. */
export interface ProcessedImage {
  /** Arquivo local (ou blob/data URI na web) para pré-visualização e upload. */
  uri: string;
  /** Mesma imagem em base64, para enviar às Cloud Functions. */
  payload: ImagePayload;
}

const removeGarmentBackground = httpsCallable<ImagePayload, ImagePayload | null>(
  functions,
  "removeGarmentBackground",
);

async function removeBackground(image: ImagePayload): Promise<string | null> {
  try {
    const result = await removeGarmentBackground(image);
    if (!result.data) return null;
    return `data:${result.data.mimeType};base64,${result.data.data}`;
  } catch (err) {
    console.warn("[ClosetMe] Falha ao remover o fundo da foto:", err);
    return null;
  }
}

/**
 * Redimensiona a foto e tenta remover o fundo (Cloud Function).
 * Se a remoção falhar, usa a foto redimensionada.
 */
export async function processGarmentImage(
  rawUri: string,
): Promise<ProcessedImage> {
  const resized = await ImageManipulator.manipulateAsync(
    rawUri,
    [{ resize: { width: 800 } }],
    {
      compress: 0.7,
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
      [{ resize: { width: 600 } }],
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

function garmentPhotoPath(userId: string, garmentId: string, mimeType: string) {
  const ext = mimeType === "image/png" ? "png" : "jpg";
  return `users/${userId}/garments/${garmentId}.${ext}`;
}

/**
 * Envia a foto da peça ao Firebase Storage (pasta privada do usuário)
 * e retorna a URL para exibição e o caminho para exclusão futura.
 */
export async function uploadGarmentPhoto(
  userId: string,
  garmentId: string,
  image: ProcessedImage,
): Promise<{ photoUrl: string; photoPath: string }> {
  const photoPath = garmentPhotoPath(userId, garmentId, image.payload.mimeType);
  const blob = await (await fetch(image.uri)).blob();
  const photoRef = ref(storage, photoPath);

  await uploadBytes(photoRef, blob, { contentType: image.payload.mimeType });
  const photoUrl = await getDownloadURL(photoRef);
  return { photoUrl, photoPath };
}

/** Remove a foto do Storage; ignora se ela já não existir. */
export async function deleteGarmentPhoto(photoPath: string): Promise<void> {
  try {
    await deleteObject(ref(storage, photoPath));
  } catch (err: any) {
    if (err?.code !== "storage/object-not-found") throw err;
  }
}

export async function pickImageFromGallery(): Promise<string | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (status !== "granted") {
    Alert.alert(
      "Permissão necessária",
      "Precisamos de acesso às suas fotos para você escolher a imagem da peça.",
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.canceled && result.assets[0]?.uri) {
    return result.assets[0].uri;
  }

  return null;
}

export async function takePhotoWithCamera(): Promise<string | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();

  if (status !== "granted") {
    Alert.alert(
      "Permissão necessária",
      "Precisamos de acesso à sua câmera para você fotografar a peça.",
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.canceled && result.assets[0]?.uri) {
    return result.assets[0].uri;
  }

  return null;
}
