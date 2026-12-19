import { Alert, Platform } from "react-native";

/**
 * Avisos e confirmações que funcionam no celular e no navegador.
 *
 * No React Native Web, `Alert.alert` não mostra nada; por isso cada tela
 * tinha seu próprio "se for web, window.alert". Aqui isso fica num só lugar.
 */

/** Mostra um aviso com botão OK; `onClose` roda depois que a pessoa fecha. */
export function showAlert(
  title: string,
  message?: string,
  onClose?: () => void,
): void {
  if (Platform.OS === "web") {
    window.alert(message ? `${title}\n\n${message}` : title);
    onClose?.();
    return;
  }
  Alert.alert(title, message, [{ text: "OK", onPress: onClose }], {
    onDismiss: onClose,
  });
}

/** Pede confirmação; resolve `true` só se a pessoa tocar no botão de ação. */
export function confirmAction({
  title,
  message,
  confirmText = "Confirmar",
  destructive = false,
}: {
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean;
}): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        {
          text: confirmText,
          style: destructive ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
