import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  configureNotificationHandler,
  syncWeeklyNotification,
} from "@/features/notifications/weeklyNotification";
import { getPreferences } from "@/features/profile/services/preferencesService";
import * as Notifications from "expo-notifications";
import { Redirect, router, Stack, type Href } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { colors } from "../../theme";

configureNotificationHandler();

/** Mantém o aviso semanal agendado e abre a tela certa ao tocar nele. */
function useWeeklyNotification() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user || Platform.OS === "web") return;
    getPreferences(user.uid)
      .then((prefs) => syncWeeklyNotification(prefs.weeklySuggestions, false))
      .catch((err) =>
        console.warn("[ClosetMe] Erro ao agendar aviso semanal:", err),
      );
  }, [user]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      // Só abre caminhos internos do app vindos da notificação.
      if (typeof url !== "string" || !url.startsWith("/")) return;
      // Evita abrir a mesma notificação de novo num próximo login.
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      router.push(url as Href);
    };
    // App aberto pela notificação (estava fechado).
    Notifications.getLastNotificationResponseAsync()
      .then(open)
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
}

export default function AppLayout() {
  const { user, isLoading } = useAuth();
  useWeeklyNotification();

  // Telas internas exigem login, mesmo abertas por link direto (RNF03).
  if (!isLoading && !user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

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
        name="help"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="photo-guide"
        // Modal: abre por cima do cadastro, que também é modal.
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="tryon"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="outfit/weekly"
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
