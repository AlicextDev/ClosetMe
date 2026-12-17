import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import type React from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MENU: {
  route: string;
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Feather>["name"];
}[] = [
  {
    route: "/settings/preferences",
    title: "Preferências",
    subtitle: "Estilos e cores que você gosta ou evita",
    icon: "sliders",
  },
  {
    route: "/settings/occasions",
    title: "Minhas ocasiões",
    subtitle: "Crie ocasiões além de trabalho, passeio e estudo",
    icon: "calendar",
  },
  {
    route: "/help",
    title: "Ajuda",
    subtitle: "Como usar cada parte do ClosetMe",
    icon: "help-circle",
  },
];

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  async function executeSignOut() {
    await signOut();
    router.replace("/(auth)/sign-in");
  }

  function handleSignOut() {
    if (Platform.OS === "web") {
      if (window.confirm("Tem certeza que deseja sair da conta?")) {
        executeSignOut();
      }
      return;
    }

    Alert.alert("Sair da conta", "Tem certeza que deseja sair?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: executeSignOut,
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.outerContainer} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Perfil</Text>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons
              name="flower"
              size={34}
              color={colors.text.primary}
            />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {user?.displayName || "Usuário ClosetMe"}
            </Text>
            <Text style={styles.userEmail}>
              {user?.email || "voce@email.com"}
            </Text>
          </View>
        </View>

        {MENU.map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route as any)}
            style={styles.menuItem}
            accessibilityRole="button"
          >
            <Feather name={item.icon} size={20} color={colors.text.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>
            <Feather
              name="chevron-right"
              size={20}
              color={colors.text.secondary}
            />
          </Pressable>
        ))}

        <View style={styles.footer}>
          <Button
            title="Sair da conta"
            variant="secondary"
            onPress={handleSignOut}
          />
          <Pressable
            onPress={() => router.push("/settings/delete-account" as any)}
            style={styles.deleteLink}
          >
            <Text style={styles.deleteText}>Excluir conta</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 500,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.scale.title1,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    marginBottom: spacing.xl,
    ...retroShadow.soft,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  menuTitle: {
    ...typography.scale.button,
    color: colors.text.primary,
  },
  menuSubtitle: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  deleteLink: {
    alignSelf: "center",
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  deleteText: {
    ...typography.scale.small,
    color: colors.semantic.error.text,
    textDecorationLine: "underline",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.primary.default,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.lg,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...typography.scale.title3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  userEmail: {
    ...typography.scale.small,
    color: colors.text.secondary,
  },
  footer: {
    marginTop: "auto",
    marginBottom: spacing.xxl,
  },
});
