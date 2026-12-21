import { ScreenHeader } from "@/components/ui/ScreenHeader";
import {
  getHelpTopic,
  HELP_TOPICS,
  type HelpTopic,
} from "@/features/help/helpContent";
import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Ajuda On-line: orientações por funcionalidade, abertas pelo menu do
 * Perfil ou pelo botão "?" de cada tela (que já abre o tópico certo).
 */
export default function HelpScreen() {
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  const initial = getHelpTopic(topic);
  const [openId, setOpenId] = useState<string | null>(initial?.id ?? null);

  // O tópico da tela de origem vem primeiro.
  const topics = initial
    ? [initial, ...HELP_TOPICS.filter((t) => t.id !== initial.id)]
    : HELP_TOPICS;

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Ajuda" />
        <Text style={styles.intro}>
          Toque num assunto para ver o passo a passo.
        </Text>
        {topics.map((t) => (
          <TopicCard
            key={t.id}
            topic={t}
            open={openId === t.id}
            onToggle={() => setOpenId(openId === t.id ? null : t.id)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function TopicCard({
  topic,
  open,
  onToggle,
}: {
  topic: HelpTopic;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggle}
        style={styles.cardHeader}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Feather name={topic.icon} size={20} color={colors.text.primary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{topic.title}</Text>
          <Text style={styles.summary}>{topic.summary}</Text>
        </View>
        <Feather
          name={open ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.text.secondary}
        />
      </Pressable>

      {open ? (
        <View style={styles.body}>
          {topic.steps.map((step, i) => (
            <View key={step} style={styles.step}>
              <Text style={styles.stepNumber}>{i + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
          {topic.id === "add-garment" ? (
            <Pressable
              onPress={() => router.push("/photo-guide")}
              style={styles.guideLink}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Feather name="sun" size={16} color={colors.text.primary} />
              <Text style={styles.guideText}>
                Ver o tutorial: fotos sem sombra
              </Text>
            </Pressable>
          ) : null}
          {topic.tips?.length ? (
            <View style={styles.tips}>
              <Text style={styles.tipsTitle}>Bom saber</Text>
              {topic.tips.map((tip) => (
                <Text key={tip} style={styles.tip}>
                  • {tip}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Sem alignItems: "center" aqui. Centralizar o pai deixava a área de
  // rolagem do tamanho do conteúdo: passava da tela (dava para arrastar
  // para os lados) ou encolhia (caixa de senha minúscula).
  outer: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  intro: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  card: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...retroShadow.soft,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  cardTitle: { ...typography.scale.button, color: colors.text.primary },
  summary: { ...typography.scale.caption, color: colors.text.secondary },
  body: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  step: { flexDirection: "row", gap: spacing.sm },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceAlt,
    textAlign: "center",
    lineHeight: 22,
    overflow: "hidden",
    ...typography.scale.caption,
    color: colors.text.primary,
  },
  stepText: {
    flex: 1,
    ...typography.scale.small,
    color: colors.text.primary,
  },
  guideLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  guideText: {
    ...typography.scale.small,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  tips: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    gap: spacing.xs,
  },
  tipsTitle: { ...typography.scale.button, color: colors.text.primary },
  tip: { ...typography.scale.small, color: colors.text.secondary },
});
