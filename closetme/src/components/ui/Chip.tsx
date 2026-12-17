import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "../../theme";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Cor da bolinha à esquerda (chips de cor). */
  dotColor?: string;
  disabled?: boolean;
}

/** Chip selecionável no padrão visual do app (RNF07). */
export function Chip({
  label,
  selected = false,
  onPress,
  dotColor,
  disabled = false,
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={[
        styles.chip,
        selected && styles.chipActive,
        disabled && styles.chipDisabled,
      ]}
    >
      {dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text style={[styles.text, selected && styles.textActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    height: touchTargets.chip,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  chipActive: {
    backgroundColor: colors.primary.default,
    ...retroShadow.soft,
  },
  chipDisabled: {
    opacity: 0.4,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderRetro,
  },
  text: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.secondary,
  },
  textActive: {
    color: colors.text.primary,
  },
});
