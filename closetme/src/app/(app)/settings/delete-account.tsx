import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { deleteAccount } from "@/features/profile/services/accountService";
import { colors, radii, spacing, typography } from "@/theme";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Exclusão da conta e de todos os dados (RF28 / UC28 / LGPD). */
export default function DeleteAccountScreen() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  function finish() {
    router.replace("/(auth)/sign-in");
  }

  async function executeDelete() {
    try {
      setDeleting(true);
      setError(undefined);
      await deleteAccount(password);
      if (Platform.OS === "web") {
        window.alert("Sua conta e todos os seus dados foram excluídos.");
        finish();
      } else {
        Alert.alert(
          "Conta excluída",
          "Sua conta e todos os seus dados foram excluídos.",
          [{ text: "OK", onPress: finish }],
        );
      }
    } catch (err: any) {
      setError(err?.message ?? "Não foi possível excluir a conta.");
    } finally {
      setDeleting(false);
    }
  }

  function handleDelete() {
    if (!password) {
      setError("Informe sua senha para confirmar.");
      return;
    }
    const message =
      "Esta ação é permanente e não pode ser desfeita. Deseja excluir sua conta?";
    if (Platform.OS === "web") {
      if (window.confirm(message)) executeDelete();
      return;
    }
    Alert.alert("Excluir conta", message, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: executeDelete },
    ]);
  }

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1, width: "100%", alignItems: "center" }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader title="Excluir conta" helpTopic="account" />

          <View style={styles.warning}>
            <Feather
              name="alert-triangle"
              size={22}
              color={colors.semantic.error.text}
            />
            <Text style={styles.warningText}>
              A exclusão é permanente. Vamos apagar sua conta e tudo o que está
              ligado a ela:
            </Text>
          </View>

          {[
            "Todas as peças do guarda-roupa e suas fotos",
            "Looks salvos",
            "Preferências e ocasiões personalizadas",
          ].map((item) => (
            <Text key={item} style={styles.item}>
              • {item}
            </Text>
          ))}

          <Text style={styles.help}>
            Para confirmar que é você, digite sua senha.
          </Text>
          <Input
            label="Senha"
            isPassword
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setError(undefined);
            }}
            error={error}
            autoCapitalize="none"
            autoComplete="current-password"
          />

          <Button
            title="Excluir minha conta"
            variant="danger"
            onPress={handleDelete}
            loading={deleting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.background, alignItems: "center" },
  content: {
    width: "100%",
    maxWidth: 500,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  warning: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.semantic.error.background,
    marginBottom: spacing.md,
  },
  warningText: {
    flex: 1,
    ...typography.scale.small,
    color: colors.semantic.error.text,
  },
  item: {
    ...typography.scale.small,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    marginLeft: spacing.sm,
  },
  help: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});
