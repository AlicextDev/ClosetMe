import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { colors, radii, retroShadow } from "../../theme";

interface TartanCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
}

const STRIPE_INDICES = Array.from({ length: 24 }, (_, i) => i);

export function TartanCard({ children, style, padding = 8 }: TartanCardProps) {
  return (
    <View style={[styles.tartanFrame, { padding }, style]}>
      {/* Listras horizontais e verticais formando o xadrez tartan */}
      <View pointerEvents="none" style={styles.patternLayer}>
        <View style={styles.horizontalStripes}>
          {STRIPE_INDICES.map((i) => (
            <View
              key={`h-${i}`}
              style={[
                styles.hStripe,
                i % 2 === 0 ? styles.stripeWhite : styles.stripeDark,
              ]}
            />
          ))}
        </View>
        <View style={styles.verticalStripes}>
          {STRIPE_INDICES.map((i) => (
            <View
              key={`v-${i}`}
              style={[
                styles.vStripe,
                i % 2 === 0 ? styles.stripeWhite : styles.stripeDark,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.innerSurface}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  tartanFrame: {
    backgroundColor: colors.tartan.base,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    overflow: "hidden",
    position: "relative",
    ...retroShadow.soft,
  },
  patternLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  horizontalStripes: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "space-between",
    gap: 10,
  },
  verticalStripes: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  hStripe: {
    width: "100%",
    height: 3,
  },
  vStripe: {
    height: "100%",
    width: 3,
  },
  stripeWhite: {
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  stripeDark: {
    backgroundColor: "rgba(43, 43, 43, 0.22)",
  },
  innerSurface: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    overflow: "hidden",
  },
});
