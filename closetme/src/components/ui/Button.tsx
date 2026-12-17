import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import {
  colors,
  radii,
  retroShadow,
  touchTargets,
  typography,
} from "../../theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger" | "secondary";
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  style?: ViewStyle;
}

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  icon,
  style,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  // useState guarda o valor animado sem ler ref durante o render.
  const [scaleAnim] = useState(() => new Animated.Value(1));

  function handlePressIn() {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
  }

  const backgroundColor =
    variant === "danger"
      ? colors.accent.default
      : variant === "secondary"
        ? colors.surface
        : colors.primary.default;

  const pressedColor =
    variant === "danger"
      ? colors.accent.pressed
      : variant === "secondary"
        ? colors.surfaceAlt
        : colors.primary.pressed;

  return (
    <Animated.View
      style={[{ transform: [{ scale: scaleAnim }] }, styles.wrapper, style]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: pressed ? pressedColor : backgroundColor },
          isDisabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={colors.text.primary} size="small" />
        ) : (
          <View style={styles.contentRow}>
            {icon && (
              <MaterialCommunityIcons
                name={icon}
                size={20}
                color={colors.text.primary}
                style={styles.icon}
              />
            )}
            <Text style={styles.text}>{title}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    borderRadius: radii.full,
    ...retroShadow.button3D,
  },
  button: {
    minHeight: touchTargets.button,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    marginRight: 8,
  },
  text: {
    ...typography.scale.button,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  disabled: {
    opacity: 0.5,
  },
});
