declare const process: { env: Record<string, string | undefined> };

import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b1 << 16) | (b2 << 8) | b3;
    result += BASE64_CHARS[(triplet >> 18) & 63];
    result += BASE64_CHARS[(triplet >> 12) & 63];
    result += i + 1 < bytes.length ? BASE64_CHARS[(triplet >> 6) & 63] : "=";
    result += i + 2 < bytes.length ? BASE64_CHARS[triplet & 63] : "=";
  }
  return result;
}

async function removeBackgroundIfConfigured(
  base64Data: string,
): Promise<string | null> {
  const apiKey = process.env.EXPO_PUBLIC_BG_REMOVAL_API_KEY;
  if (!apiKey || apiKey === "sua_chave_poof_aqui") {
    console.warn(
      "[ClosetMe] EXPO_PUBLIC_BG_REMOVAL_API_KEY não carregada do .env",
    );
    return null;
  }

  try {
    const formData = new FormData();
    formData.append("image_file_b64", base64Data);

    const response = await fetch("https://api.poof.bg/v1/remove", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn("[ClosetMe] Erro na Poof API:", response.status, errorText);
      return null;
    }

    const buffer = await response.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);
    return `data:image/png;base64,${base64}`;
  } catch (err) {
    console.warn("[ClosetMe] Falha na requisição de fundo:", err);
    return null;
  }
}

export async function processGarmentImage(rawUri: string): Promise<string> {
  const resized = await ImageManipulator.manipulateAsync(
    rawUri,
    [{ resize: { width: 800 } }],
    {
      compress: 0.7,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  if (resized.base64) {
    const cutoutDataUri = await removeBackgroundIfConfigured(resized.base64);

    if (cutoutDataUri) {
      let width = 400;
      while (width >= 220) {
        const attempt = await ImageManipulator.manipulateAsync(
          cutoutDataUri,
          [{ resize: { width } }],
          {
            format: ImageManipulator.SaveFormat.PNG,
            base64: true,
          },
        );

        if (attempt.base64) {
          const candidate = `data:image/png;base64,${attempt.base64}`;
          if (candidate.length < 800000) {
            return candidate;
          }
        }
        width -= 70;
      }

      const fallbackJpg = await ImageManipulator.manipulateAsync(
        cutoutDataUri,
        [{ resize: { width: 600 } }],
        {
          compress: 0.6,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        },
      );

      if (fallbackJpg.base64) {
        return `data:image/jpeg;base64,${fallbackJpg.base64}`;
      }
    }
  }

  const compressed = await ImageManipulator.manipulateAsync(
    resized.uri,
    [{ resize: { width: 800 } }],
    {
      compress: 0.6,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  if (compressed.base64) {
    return `data:image/jpeg;base64,${compressed.base64}`;
  }

  return compressed.uri;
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
