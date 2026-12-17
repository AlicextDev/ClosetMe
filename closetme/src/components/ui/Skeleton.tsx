import { useEffect } from "react";
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors, radii, spacing } from "../../theme";

/** Bloco que "respira" no lugar do conteúdo que ainda está carregando. */
export function SkeletonBlock({
  width = "100%",
  height,
  radius = radii.sm,
  style,
}: {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 750, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse]);

  const animated = useAnimatedStyle(() => ({
    opacity: 0.45 + pulse.value * 0.4,
  }));

  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, borderRadius: radius },
        style,
        animated,
      ]}
    />
  );
}

/** Esqueleto da grade de peças (2 colunas), com o formato dos cartões. */
export function SkeletonGarmentGrid({ count = 6 }: { count?: number }) {
  return (
    <View
      style={styles.grid}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando peças"
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.card}>
          <SkeletonBlock height={136} radius={0} />
          <View style={styles.cardInfo}>
            <SkeletonBlock width="75%" height={14} />
            <SkeletonBlock width="50%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Esqueleto de lista: cartões em linha (looks, ocasiões, preferências). */
export function SkeletonList({
  count = 4,
  rowHeight = 72,
}: {
  count?: number;
  rowHeight?: number;
}) {
  return (
    <View
      style={styles.list}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.row, { height: rowHeight }]}>
          <SkeletonBlock
            width={rowHeight - 24}
            height={rowHeight - 24}
            radius={radii.md}
          />
          <View style={styles.rowText}>
            <SkeletonBlock width="70%" height={14} />
            <SkeletonBlock width="45%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Esqueleto de tela de detalhe: foto grande e linhas de informação. */
export function SkeletonDetail() {
  return (
    <View
      style={styles.detail}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
    >
      <SkeletonBlock width={42} height={42} radius={radii.full} />
      <SkeletonBlock height={320} radius={radii.card} />
      <SkeletonBlock width="60%" height={24} />
      <SkeletonBlock width="40%" height={14} />
      <SkeletonBlock height={56} radius={radii.md} />
      <SkeletonBlock height={56} radius={radii.md} />
    </View>
  );
}

const styles = StyleSheet.create({
  detail: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.screenPadding,
    paddingTop: spacing.huge,
    backgroundColor: colors.background,
  },
  block: {
    backgroundColor: colors.line,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.lg,
    paddingHorizontal: spacing.screenPadding,
  },
  card: {
    width: "48%",
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  cardInfo: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  rowText: {
    flex: 1,
    gap: spacing.sm,
  },
});
