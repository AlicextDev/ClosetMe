import { Chip } from "@/components/ui/Chip";
import { COLORS, SEASONS, STYLES } from "@/constants";
import { colors, motion, radii, spacing, typography } from "@/theme";
import type React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";
import { toggleValue, type GarmentFilters } from "../utils/garmentFilters";

/** Painel de filtros do guarda-roupa: cor, estilo e estação. */
export function WardrobeFilterPanel({
  filters,
  setFilters,
}: {
  filters: GarmentFilters;
  setFilters: React.Dispatch<React.SetStateAction<GarmentFilters>>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.duration.base)}
      exiting={FadeOutUp.duration(motion.duration.fast)}
      style={styles.panel}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Cor</Text>
        <View style={styles.chips}>
          {COLORS.map((c) => (
            <Chip
              key={c.id}
              label={c.label}
              dotColor={c.hex}
              selected={filters.colors.includes(c.id)}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  colors: toggleValue(f.colors, c.id),
                }))
              }
            />
          ))}
        </View>
        <Text style={styles.label}>Estilo</Text>
        <View style={styles.chips}>
          {STYLES.map((st) => (
            <Chip
              key={st.id}
              label={st.label}
              selected={filters.styles.includes(st.id)}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  styles: toggleValue(f.styles, st.id),
                }))
              }
            />
          ))}
        </View>
        <Text style={styles.label}>Estação</Text>
        <View style={styles.chips}>
          {SEASONS.filter((se) => se.id !== "all_year").map((se) => (
            <Chip
              key={se.id}
              label={se.label}
              selected={filters.seasons.includes(se.id)}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  seasons: toggleValue(f.seasons, se.id),
                }))
              }
            />
          ))}
        </View>
        <Text style={styles.hint}>
          Peças de “Todo ano” aparecem em qualquer estação.
        </Text>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    maxHeight: 260,
    overflow: "hidden",
    marginHorizontal: spacing.screenPadding,
    marginBottom: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.md,
  },
  label: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  hint: {
    ...typography.scale.caption,
    color: colors.text.secondary,
  },
});
