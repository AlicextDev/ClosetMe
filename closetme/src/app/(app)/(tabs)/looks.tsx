import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { OCCASION_STYLE_RULES, OCCASIONS, STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { generateOutfitRecommendation } from "@/features/outfits/services/recommendationService";
import { listCustomOccasions } from "@/features/profile/services/occasionService";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
} from "@/features/profile/services/preferencesService";
import { useGarments } from "@/features/wardrobe/hooks/useGarments";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type {
  CustomOccasion,
  GarmentStyle,
  Occasion,
  UserPreferences,
} from "@/types";
import { HelpButton } from "@/components/ui/HelpButton";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LooksScreen() {
  const { user } = useAuth();
  const { garments } = useGarments();
  const [customOccasions, setCustomOccasions] = useState<CustomOccasion[]>([]);
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  // Ocasião padrão ("work") ou personalizada ("custom:<id>").
  const [selectedOccasion, setSelectedOccasion] = useState<string>("work");
  const [selectedStyle, setSelectedStyle] = useState<GarmentStyle | null>(
    "casual",
  );
  const [missingMessage, setMissingMessage] = useState<string | null>(null);

  // Recarrega ocasiões e preferências ao voltar do Perfil.
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      Promise.all([listCustomOccasions(user.uid), getPreferences(user.uid)])
        .then(([occasions, prefs]) => {
          if (!active) return;
          setCustomOccasions(occasions);
          setPreferences(prefs);
          // Se a ocasião escolhida foi apagada, volta para "Trabalho".
          setSelectedOccasion((current) =>
            current.startsWith("custom:") &&
            !occasions.some((o) => `custom:${o.id}` === current)
              ? "work"
              : current,
          );
        })
        .catch((err) =>
          console.warn(
            "[ClosetMe] Erro ao carregar ocasiões/preferências:",
            err,
          ),
        );
      return () => {
        active = false;
      };
    }, [user]),
  );

  function handleSelectOccasion(key: string) {
    setSelectedOccasion(key);
    setMissingMessage(null);
  }

  function handleSelectStyle(st: GarmentStyle) {
    setSelectedStyle(st);
    setMissingMessage(null);
  }

  function handleGenerate() {
    if (!selectedStyle) {
      setMissingMessage("Selecione um estilo para montar o look.");
      return;
    }

    const custom = selectedOccasion.startsWith("custom:")
      ? customOccasions.find((o) => `custom:${o.id}` === selectedOccasion)
      : undefined;
    const occasion = (custom ? "work" : selectedOccasion) as Occasion;
    const occasionStyles = custom
      ? custom.styles
      : OCCASION_STYLE_RULES[occasion] || [];

    const result = generateOutfitRecommendation(
      garments,
      occasionStyles,
      selectedStyle,
      preferences,
    );

    if (!result.success) {
      setMissingMessage(
        result.message || "Faltam peças para montar este look.",
      );
      return;
    }

    setMissingMessage(null);
    const garmentIds = (result.garments || []).map((g) => g.id).join(",");
    router.push({
      pathname: "/outfit/suggestion" as any,
      params: {
        occasion: custom ? "custom" : occasion,
        occasionName: custom?.name ?? "",
        customOccasionId: custom?.id ?? "",
        style: selectedStyle,
        garmentIds,
      },
    });
  }

  return (
    <SafeAreaView style={styles.outerContainer} edges={["top"]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Pedir look</Text>
          <View style={styles.headerActions}>
            <HelpButton topic="looks" />
            <Pressable
              hitSlop={8}
              onPress={() => router.push("/outfit/saved" as any)}
              style={styles.heartButton}
              accessibilityLabel="Looks salvos"
            >
              <Feather name="heart" size={22} color={colors.accent.default} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => router.push("/outfit/weekly" as any)}
            style={styles.weeklyCard}
            accessibilityRole="button"
          >
            <Feather name="calendar" size={22} color={colors.text.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.weeklyTitle}>Looks da semana</Text>
              <Text style={styles.weeklySubtitle}>
                Uma sugestão para cada dia, pronta toda segunda.
              </Text>
            </View>
            <Feather
              name="chevron-right"
              size={20}
              color={colors.text.secondary}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push("/tryon" as any)}
            style={[styles.weeklyCard, styles.tryOnCard]}
            accessibilityRole="button"
          >
            <Feather name="user" size={22} color={colors.text.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.weeklyTitle}>Provador virtual</Text>
              <Text style={styles.weeklySubtitle}>
                Veja as peças em você, com ou sem IA.
              </Text>
            </View>
            <Feather
              name="chevron-right"
              size={20}
              color={colors.text.secondary}
            />
          </Pressable>

          <Text style={styles.sectionTitle}>Para qual ocasião?</Text>
          <View style={styles.chipsRow}>
            {OCCASIONS.map((occ) => (
              <Chip
                key={occ.id}
                label={occ.label}
                selected={selectedOccasion === occ.id}
                onPress={() => handleSelectOccasion(occ.id)}
              />
            ))}
            {customOccasions.map((occ) => (
              <Chip
                key={occ.id}
                label={occ.name}
                selected={selectedOccasion === `custom:${occ.id}`}
                onPress={() => handleSelectOccasion(`custom:${occ.id}`)}
              />
            ))}
            <Chip
              label="+ Nova ocasião"
              onPress={() => router.push("/settings/occasions" as any)}
            />
          </View>

          <Text style={styles.sectionTitle}>Qual estilo?</Text>
          <View style={styles.chipsRow}>
            {STYLES.map((st) => {
              const isSelected = selectedStyle === st.id;
              return (
                <Pressable
                  key={st.id}
                  onPress={() => handleSelectStyle(st.id)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {missingMessage && (
            <View style={styles.warningCard}>
              <Feather
                name="alert-circle"
                size={20}
                color={colors.semantic.warning.text}
              />
              <Text style={styles.warningText}>{missingMessage}</Text>
            </View>
          )}

          <Button
            title="Gerar look"
            icon="creation"
            onPress={handleGenerate}
            style={styles.generateButton}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  outerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 500,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.xxl,
  },
  title: {
    ...typography.scale.title1,
    color: colors.text.primary,
  },
  heartButton: {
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
  scrollContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.huge,
  },
  weeklyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.primary.default,
    marginBottom: spacing.xxl,
    ...retroShadow.soft,
  },
  tryOnCard: {
    backgroundColor: colors.surface,
    marginTop: -spacing.lg,
  },
  weeklyTitle: {
    ...typography.scale.button,
    color: colors.text.primary,
  },
  weeklySubtitle: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.scale.title2,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.xxxl,
  },
  chip: {
    height: touchTargets.chip,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActive: {
    backgroundColor: colors.primary.default,
    ...retroShadow.soft,
  },
  chipText: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.text.primary,
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.semantic.warning.background,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  warningText: {
    flex: 1,
    ...typography.scale.small,
    color: colors.semantic.warning.text,
  },
  generateButton: {
    marginTop: spacing.xs,
  },
});
