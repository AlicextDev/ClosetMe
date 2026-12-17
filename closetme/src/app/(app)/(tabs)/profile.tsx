import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

        <View style={styles.footer}>
          <Button
            title="Sair da conta"
            variant="danger"
            onPress={handleSignOut}
          />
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
    marginBottom: spacing.xxxl,
    ...retroShadow.soft,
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
