import * as ImageManipulator from "expo-image-manipulator";

/**
 * Prepara a foto pessoal do provador: só reduz o tamanho para a tela ficar
 * leve. A foto fica no celular: não é enviada nem guardada pelo ClosetMe.
 */
export async function preparePersonPhoto(rawUri: string): Promise<string> {
  const resized = await ImageManipulator.manipulateAsync(
    rawUri,
    [{ resize: { width: 1080 } }],
    { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
  );
  return resized.uri;
}
