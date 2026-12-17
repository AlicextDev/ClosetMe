import type { HelpTopicId } from "@/features/help/helpContent";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "../../theme";
import { HelpButton } from "./HelpButton";

/**
 * Cabeçalho com botão de voltar, usado nas telas internas. Com `helpTopic`,
 * mostra o botão "?" da Ajuda On-line.
 */
export function ScreenHeader({
  title,
  helpTopic,
}: {
  title: string;
  helpTopic?: HelpTopicId;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        hitSlop={12}
        onPress={() => router.back()}
        style={styles.backButton}
        accessibilityLabel="Voltar"
      >
        <Feather name="chevron-left" size={24} color={colors.text.primary} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {helpTopic ? (
        <HelpButton topic={helpTopic} />
      ) : (
        <View style={{ width: touchTargets.chip }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  backButton: {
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
  title: {
    flex: 1,
    textAlign: "center",
    ...typography.scale.title2,
    color: colors.text.primary,
    marginHorizontal: spacing.sm,
  },
});
