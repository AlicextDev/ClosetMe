import { haptics } from "@/lib/haptics";
import { colors, motion, radii, typography } from "@/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

function TabIcon({
  name,
  focused,
}: {
  name: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  focused: boolean;
}) {
  const active = useSharedValue(focused ? 1 : 0);
  const bounce = useSharedValue(1);

  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, motion.spring.gentle);
    if (focused) {
      bounce.value = withSequence(
        withSpring(1.18, motion.spring.bouncy),
        withSpring(1, motion.spring.press),
      );
    }
  }, [focused, active, bounce]);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      active.value,
      [0, 1],
      ["rgba(0,0,0,0)", colors.primary.default],
    ),
    borderColor: interpolateColor(
      active.value,
      [0, 1],
      ["rgba(0,0,0,0)", colors.borderRetro],
    ),
    transform: [{ scaleX: 0.7 + active.value * 0.3 }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));

  return (
    <Animated.View style={styles.iconSlot}>
      <Animated.View style={[styles.iconPill, pillStyle]} />
      <Animated.View style={iconStyle}>
        <MaterialCommunityIcons
          name={name}
          size={22}
          color={focused ? colors.text.primary : colors.text.secondary}
        />
      </Animated.View>
    </Animated.View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.select() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 2,
          borderTopColor: colors.borderRetro,
          height: 76,
          paddingBottom: 12,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          ...typography.scale.caption,
          fontFamily: typography.fontFamily.button,
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: "Guarda-roupa",
          tabBarIcon: ({ focused }) => (
            <TabIcon name="hanger" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="looks"
        options={{
          title: "Looks",
          tabBarIcon: ({ focused }) => (
            <TabIcon name="creation" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ focused }) => (
            <TabIcon name="account-outline" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconSlot: {
    width: 52,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radii.full,
    borderWidth: 1.5,
  },
});
