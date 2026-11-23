import type { TextStyle } from "react-native";

export const typography = {
  fontFamily: {
    title: "Fredoka_700Bold",
    titleSemi: "Fredoka_600SemiBold",
    body: "Manrope_400Regular",
    bodyBold: "Manrope_700Bold",
    button: "Manrope_700Bold",
  },
  scale: {
    display: {
      fontFamily: "Fredoka_700Bold",
      fontSize: 38,
      lineHeight: 44,
    } as TextStyle,
    title1: {
      fontFamily: "Fredoka_700Bold",
      fontSize: 28,
      lineHeight: 34,
    } as TextStyle,
    title2: {
      fontFamily: "Fredoka_700Bold",
      fontSize: 22,
      lineHeight: 28,
    } as TextStyle,
    title3: {
      fontFamily: "Fredoka_600SemiBold",
      fontSize: 18,
      lineHeight: 24,
    } as TextStyle,
    body: {
      fontFamily: "Manrope_400Regular",
      fontSize: 16,
      lineHeight: 24,
    } as TextStyle,
    small: {
      fontFamily: "Manrope_400Regular",
      fontSize: 14,
      lineHeight: 20,
    } as TextStyle,
    button: {
      fontFamily: "Manrope_700Bold",
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "700",
    } as TextStyle,
    caption: {
      fontFamily: "Manrope_400Regular",
      fontSize: 12,
      lineHeight: 16,
    } as TextStyle,
  },
} as const;
