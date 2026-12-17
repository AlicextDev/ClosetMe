import { MaterialCommunityIcons } from "@expo/vector-icons";
import type React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { colors, radii, touchTargets, typography } from "../../theme";
import { Pressable3D } from "./Pressable3D";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger" | "secondary";
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  style?: ViewStyle;
}

const BACKGROUND = {
  primary: colors.primary.default,
  danger: colors.accent.default,
  secondary: colors.surface,
} as const;

/** Botão principal: afunda sobre a sombra ao tocar (Pressable3D). */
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

  return (
    <Pressable3D
      onPress={onPress}
      disabled={isDisabled}
      borderRadius={radii.full}
      depth={{ x: 2, y: 4 }}
      style={[styles.wrapper, style]}
      faceStyle={[
        styles.button,
        { backgroundColor: BACKGROUND[variant] },
        isDisabled && styles.disabled,
      ]}
      accessibilityLabel={title}
      accessibilityState={{ busy: loading }}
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
    </Pressable3D>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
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
