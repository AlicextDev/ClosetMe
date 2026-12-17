import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { haptics } from "../../lib/haptics";
import {
  colors,
  motion,
  radii,
  spacing,
  touchTargets,
  typography,
} from "../../theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Cor da bolinha à esquerda (chips de cor). */
  dotColor?: string;
  disabled?: boolean;
}

/** Deslocamento da sombra do chip selecionado. */
const DEPTH = 3;

/**
 * Chip selecionável no padrão visual do app (RNF07). Ao ser marcado, ganha
 * fundo amarelo e sombra com um pequeno "salto"; ao tocar, afunda.
 */
export function Chip({
  label,
  selected = false,
  onPress,
  dotColor,
  disabled = false,
}: ChipProps) {
  const active = useSharedValue(selected ? 1 : 0);
  const pressed = useSharedValue(0);
  const pop = useSharedValue(1);

  useEffect(() => {
    active.value = withTiming(selected ? 1 : 0, {
      duration: motion.duration.fast,
    });
    if (selected) {
      pop.value = withSequence(
        withTiming(1.06, { duration: motion.duration.instant }),
        withSpring(1, motion.spring.bouncy),
      );
    }
  }, [selected, active, pop]);

  const slabStyle = useAnimatedStyle(() => ({ opacity: active.value }));

  const faceStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      active.value,
      [0, 1],
      [colors.surface, colors.primary.default],
    ),
    transform: [
      { translateX: pressed.value * DEPTH * active.value },
      { translateY: pressed.value * DEPTH * active.value },
      { scale: pop.value * (1 - pressed.value * 0.04 * (1 - active.value)) },
    ],
  }));

  return (
    <View style={disabled && styles.chipDisabled}>
      <Animated.View pointerEvents="none" style={[styles.slab, slabStyle]} />
      <AnimatedPressable
        onPress={() => {
          haptics.select();
          onPress();
        }}
        onPressIn={() => {
          pressed.value = withTiming(1, { duration: motion.duration.instant });
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, motion.spring.press);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        style={[styles.chip, faceStyle]}
      >
        {dotColor ? (
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
        ) : null}
        <Text style={[styles.text, selected && styles.textActive]}>
          {label}
        </Text>
      </AnimatedPressable>
    </View>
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
  },
  slab: {
    position: "absolute",
    top: DEPTH,
    left: DEPTH,
    right: -DEPTH,
    bottom: -DEPTH,
    borderRadius: radii.full,
    backgroundColor: colors.borderRetro,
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
