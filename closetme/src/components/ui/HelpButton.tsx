import type { HelpTopicId } from "@/features/help/helpContent";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { colors, radii, retroShadow, touchTargets } from "../../theme";

/** Botão "?" que abre a Ajuda On-line já no tópico da tela. */
export function HelpButton({ topic }: { topic: HelpTopicId }) {
  return (
    <Pressable
      hitSlop={8}
      onPress={() =>
        router.push({ pathname: "/help" as any, params: { topic } })
      }
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel="Ajuda desta tela"
    >
      <Feather name="help-circle" size={20} color={colors.text.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    ...retroShadow.soft,
  },
});
