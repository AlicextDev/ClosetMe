import { colors, motion, radii, spacing, typography } from "@/theme";
import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/**
 * Etapas mostradas enquanto a IA trabalha. O serviço não informa o
 * progresso real; as etapas seguem o tempo médio medido (~25 s), para a
 * espera não parecer travada.
 */
const STAGES = [
  { at: 0, icon: "upload-cloud", text: "Enviando sua foto" },
  { at: 4, icon: "user", text: "Encontrando o seu corpo na foto" },
  { at: 12, icon: "scissors", text: "Ajustando a peça ao corpo" },
  { at: 22, icon: "feather", text: "Costurando os detalhes" },
  { at: 32, icon: "clock", text: "Quase pronto, só mais um pouco" },
] as const;

/** Tempo em que a barra chega perto do fim (ela nunca chega a 100%). */
const EXPECTED_SECONDS = 30;

export function GeneratingProgress() {
  const [seconds, setSeconds] = useState(0);
  const progress = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    // Avança rápido no começo e desacelera: chega a 92% no tempo esperado.
    progress.value = withTiming(0.92, {
      duration: EXPECTED_SECONDS * 1000,
      easing: Easing.out(Easing.cubic),
    });
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 600 }),
        withTiming(1, { duration: 600 }),
      ),
      -1,
    );
    return () => clearInterval(timer);
  }, [progress, pulse]);

  const stageIndex = STAGES.reduce(
    (current, stage, i) => (seconds >= stage.at ? i : current),
    0,
  );
  const stage = STAGES[stageIndex];

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View
      style={styles.box}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${stage.text}. ${seconds} segundos.`}
    >
      <View style={styles.stageRow}>
        <Animated.View style={[styles.iconCircle, iconStyle]}>
          <Feather name={stage.icon} size={18} color={colors.text.primary} />
        </Animated.View>
        <Animated.Text
          key={stageIndex}
          entering={FadeIn.duration(motion.duration.base)}
          exiting={FadeOut.duration(motion.duration.fast)}
          style={styles.stageText}
        >
          {stage.text}
        </Animated.Text>
        <Text style={styles.seconds}>{seconds} s</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
      <View style={styles.dots}>
        {STAGES.slice(0, 4).map((s, i) => (
          <View
            key={s.text}
            style={[styles.dot, i <= stageIndex && styles.dotDone]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  stageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.primary.default,
    justifyContent: "center",
    alignItems: "center",
  },
  stageText: {
    flex: 1,
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  seconds: {
    ...typography.scale.caption,
    color: colors.text.secondary,
  },
  track: {
    height: 14,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    backgroundColor: colors.primary.default,
    borderRightWidth: 1.5,
    borderRightColor: colors.borderRetro,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surfaceAlt,
  },
  dotDone: {
    backgroundColor: colors.accent.default,
  },
});
