import { Photo } from "@/components/ui/Photo";
import { colors, motion, radii, spacing, typography } from "@/theme";
import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
} from "react-native-reanimated";

/**
 * Comparador antes/depois: a foto original fica por baixo e o resultado da
 * IA por cima, cortado na linha divisória. Arraste a alça (ou toque em
 * qualquer ponto) para comparar.
 */
export function BeforeAfter({
  beforeUri,
  afterUri,
}: {
  beforeUri: string;
  afterUri: string;
}) {
  const [width, setWidth] = useState(0);
  // Fração da largura mostrada com o resultado (lado esquerdo).
  const split = useSharedValue(1);

  // Ao aparecer, a divisória mostra rapidamente a foto original e volta,
  // para indicar que dá para comparar.
  useEffect(() => {
    split.set(
      withSequence(
        withDelay(400, withSpring(0.35, motion.spring.gentle)),
        withDelay(250, withSpring(0.5, motion.spring.gentle)),
      ),
    );
  }, [afterUri, split]);

  const gesture = useMemo(() => {
    const move = (x: number) => {
      "worklet";
      if (width > 0) split.set(Math.min(1, Math.max(0, x / width)));
    };
    const pan = Gesture.Pan()
      .onBegin((e) => move(e.x))
      .onUpdate((e) => move(e.x));
    const tap = Gesture.Tap().onEnd((e) => move(e.x));
    return Gesture.Race(pan, tap);
  }, [width, split]);

  const clipStyle = useAnimatedStyle(() => ({
    width: split.get() * width,
  }));
  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: split.get() * width }],
  }));

  return (
    <Animated.View entering={FadeIn.duration(motion.duration.slow)}>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.frame}
          onLayout={(e: LayoutChangeEvent) =>
            setWidth(e.nativeEvent.layout.width)
          }
          accessibilityLabel="Comparar foto original e resultado. Arraste para os lados."
        >
          <Photo source={{ uri: beforeUri }} style={styles.full} />
          <Animated.View style={[styles.clip, clipStyle]}>
            <Photo
              source={{ uri: afterUri }}
              style={[styles.full, { width: width || "100%" }]}
            />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.handleLine, handleStyle]}
          >
            <View style={styles.handleKnob}>
              <Feather name="code" size={16} color={colors.text.primary} />
            </View>
          </Animated.View>
          <Text style={[styles.tag, styles.tagLeft]}>Com a peça</Text>
          <Text style={[styles.tag, styles.tagRight]}>Original</Text>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    marginTop: spacing.md,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },
  full: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  clip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
  },
  handleLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -1.5,
    width: 3,
    backgroundColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
  },
  handleKnob: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.primary.default,
    justifyContent: "center",
    alignItems: "center",
  },
  tag: {
    position: "absolute",
    bottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    overflow: "hidden",
    ...typography.scale.caption,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  tagLeft: { left: spacing.sm },
  tagRight: { right: spacing.sm },
});
