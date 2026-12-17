import type React from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { haptics } from "../../lib/haptics";
import { colors, motion } from "../../theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Pressable3DProps {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** Deslocamento da sombra dura (o quanto a face "afunda" ao tocar). */
  depth?: { x: number; y: number };
  borderRadius: number;
  /** Estilo da face (fundo, borda, padding). */
  faceStyle?: StyleProp<ViewStyle>;
  /** Estilo do contêiner externo (largura, margens). */
  style?: StyleProp<ViewStyle>;
  /** Sem sombra: a face só encolhe um pouco ao tocar. */
  flat?: boolean;
  haptic?: "tap" | "select" | "none";
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "link";
  accessibilityState?: AccessibilityState;
  hitSlop?: number;
}

/**
 * Superfície tocável no estilo neo-brutalista do app: a sombra preta é uma
 * placa atrás da face; ao tocar, a face desce sobre a placa como uma tecla e
 * volta com uma mola. A animação roda na thread de UI (Reanimated).
 */
export function Pressable3D({
  children,
  onPress,
  disabled = false,
  depth = { x: 2, y: 4 },
  borderRadius,
  faceStyle,
  style,
  flat = false,
  haptic = "tap",
  accessibilityLabel,
  accessibilityRole = "button",
  accessibilityState,
  hitSlop,
}: Pressable3DProps) {
  const pressed = useSharedValue(0);

  const faceAnimated = useAnimatedStyle(() =>
    flat
      ? { transform: [{ scale: 1 - pressed.value * 0.04 }] }
      : {
          transform: [
            { translateX: pressed.value * depth.x },
            { translateY: pressed.value * depth.y },
          ],
        },
  );

  return (
    <View style={style}>
      {!flat && !disabled ? (
        <View
          pointerEvents="none"
          style={[
            styles.slab,
            {
              borderRadius,
              top: depth.y,
              left: depth.x,
              right: -depth.x,
              bottom: -depth.y,
            },
          ]}
        />
      ) : null}
      <AnimatedPressable
        onPress={() => {
          if (haptic !== "none") haptics[haptic]();
          onPress?.();
        }}
        onPressIn={() => {
          pressed.value = withTiming(1, { duration: motion.duration.instant });
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, motion.spring.press);
        }}
        disabled={disabled}
        hitSlop={hitSlop}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled, ...accessibilityState }}
        style={[{ borderRadius }, faceStyle, faceAnimated]}
      >
        {children}
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  slab: {
    position: "absolute",
    backgroundColor: colors.borderRetro,
  },
});
