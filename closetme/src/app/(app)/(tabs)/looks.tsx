import { Button } from "@/components/ui/Button";
import { OCCASIONS, STYLES } from "@/constants";
import { generateOutfitRecommendation } from "@/features/outfits/services/recommendationService";
import { useGarments } from "@/features/wardrobe/hooks/useGarments";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type { GarmentStyle, Occasion } from "@/types";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LooksScreen() {
  const { garments } = useGarments();
  const [selectedOccasion, setSelectedOccasion] = useState<Occasion | null>(
    "work",
  );
  const [selectedStyle, setSelectedStyle] = useState<GarmentStyle | null>(
    "casual",
  );
  const [missingMessage, setMissingMessage] = useState<string | null>(null);

  function handleSelectOccasion(occ: Occasion) {
    setSelectedOccasion(occ);
    setMissingMessage(null);
  }

  function handleSelectStyle(st: GarmentStyle) {
    setSelectedStyle(st);
    setMissingMessage(null);
  }

  function handleGenerate() {
    if (!selectedOccasion || !selectedStyle) {
      setMissingMessage(
        "Selecione uma ocasião e um estilo para montar o look.",
      );
      return;
    }

    const result = generateOutfitRecommendation(
      garments,
      selectedOccasion,
      selectedStyle,
    );

    if (!result.success) {
      setMissingMessage(
        result.message || "Faltam peças para montar este look.",
      );
      return;
    }

    setMissingMessage(null);
    const garmentIds = (result.garments || []).map((g: any) => g.id).join(",");
    router.push({
      pathname: "/outfit/suggestion" as any,
      params: {
        occasion: selectedOccasion,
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
          <Pressable
            hitSlop={8}
            onPress={() => router.push("/outfit/saved" as any)}
            style={styles.heartButton}
          >
            <Feather name="heart" size={22} color={colors.accent.default} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>Para qual ocasião?</Text>
          <View style={styles.chipsRow}>
            {OCCASIONS.map((occ) => {
              const isSelected = selectedOccasion === occ.id;
              return (
                <Pressable
                  key={occ.id}
                  onPress={() => handleSelectOccasion(occ.id)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {occ.label}
                  </Text>
                </Pressable>
              );
            })}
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
