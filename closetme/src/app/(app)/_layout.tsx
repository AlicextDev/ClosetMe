import { Stack } from "expo-router";
import { colors } from "../../theme";

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="garment/new"
        options={{
          presentation: "modal",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="garment/edit/[id]"
        options={{
          presentation: "modal",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="garment/[id]"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="outfit/suggestion"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="outfit/saved"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      {[
        "settings/preferences",
        "settings/occasions",
        "settings/delete-account",
      ].map((name) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{ headerShown: false, animation: "slide_from_right" }}
        />
      ))}
    </Stack>
  );
}
