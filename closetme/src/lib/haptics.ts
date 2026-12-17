import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Vibrações curtas de resposta ao toque. Na web não fazem nada, e qualquer
 * falha (aparelho sem motor de vibração) é ignorada.
 */
const enabled = Platform.OS === "ios" || Platform.OS === "android";

function run(effect: () => Promise<void>) {
  if (!enabled) return;
  effect().catch(() => {});
}

export const haptics = {
  /** Toque em botão. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Marcar/desmarcar opção (chips, filtros). */
  select: () => run(() => Haptics.selectionAsync()),
  /** Ação concluída (salvar look, peça cadastrada). */
  success: () =>
    run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** Ação destrutiva confirmada ou erro. */
  warning: () =>
    run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    ),
};
