import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { colors, motion } from "../../../theme";

const SPARKS = 8;
const SPARK_DISTANCE = 64;

function Spark({ index, progress }: { index: number; progress: any }) {
  const angle = (index / SPARKS) * Math.PI * 2;
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85,
      transform: [
        { translateX: Math.cos(angle) * SPARK_DISTANCE * p },
        { translateY: Math.sin(angle) * SPARK_DISTANCE * p },
        { scale: 1 - p * 0.6 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.spark,
        {
          backgroundColor:
            index % 2 ? colors.primary.default : colors.accent.default,
        },
        style,
      ]}
    />
  );
}

/**
 * Coração que salta com faíscas ao salvar um look. Aparece por cima do
 * conteúdo, sem bloquear toques, e some sozinho.
 */
export function HeartBurst({ onDone }: { onDone?: () => void }) {
  const heart = useSharedValue(0);
  const sparks = useSharedValue(0);

  useEffect(() => {
    heart.value = withSequence(
      withSpring(1.25, motion.spring.bouncy),
      withSpring(1, motion.spring.press),
      withDelay(450, withTiming(0, { duration: motion.duration.base })),
    );
    sparks.value = withDelay(
      80,
      withTiming(1, { duration: motion.duration.slow * 2 }),
    );
    const timer = setTimeout(() => onDone?.(), 1400);
    return () => clearTimeout(timer);
  }, [heart, sparks, onDone]);

  const heartStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, heart.value * 2),
    transform: [{ scale: heart.value }],
  }));

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {Array.from({ length: SPARKS }, (_, i) => (
        <Spark key={i} index={i} progress={sparks} />
      ))}
      <Animated.View style={[styles.heart, heartStyle]}>
        <MaterialCommunityIcons
          name="heart"
          size={56}
          color={colors.accent.default}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  heart: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
  },
  spark: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
  },
});
