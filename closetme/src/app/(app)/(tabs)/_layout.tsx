import { colors, radii, typography } from "@/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

function TabIcon({
  name,
  focused,
}: {
  name: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  focused: boolean;
}) {
  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      <MaterialCommunityIcons
        name={name}
        size={22}
        color={focused ? colors.text.primary : colors.text.secondary}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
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
  iconPill: {
    width: 52,
    height: 32,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPillActive: {
    backgroundColor: colors.primary.default,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
  },
});
