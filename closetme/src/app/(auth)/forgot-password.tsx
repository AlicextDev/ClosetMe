import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  MIN_PASSWORD_LENGTH,
  resetPasswordWithCode,
  sendPasswordResetCode,
  translateAuthError,
} from "@/features/auth/services/authService";
import { haptics } from "@/lib/haptics";
import {
  colors,
  motion,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

/** Tempo de espera antes de reenviar o código (o Supabase limita os envios). */
const RESEND_SECONDS = 60;

type Step = "email" | "code";

/**
 * Recuperação de senha em duas etapas, sem depender de links: o e-mail traz
 * um código numérico (6 a 10 dígitos, conforme o projeto Supabase), que o app confere antes de gravar a senha nova.
 */
export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleSend() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Informe um e-mail válido.");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      await sendPasswordResetCode(email);
      setStep("code");
      setCooldown(RESEND_SECONDS);
      haptics.success();
    } catch (err: any) {
      setError(translateAuthError(err?.code ?? ""));
      haptics.warning();
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (!/^\d{6,10}$/.test(code.trim())) {
      setError("Digite o código que chegou no seu e-mail.");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `A senha nova precisa ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`,
      );
      return;
    }
    if (password !== confirm) {
      setError("As duas senhas não são iguais.");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      await resetPasswordWithCode(email, code, password);
      haptics.success();
      // O código abre uma sessão: a pessoa já entra com a senha nova.
      router.replace("/(app)/(tabs)/wardrobe");
    } catch (err: any) {
      setError(translateAuthError(err?.code ?? ""));
      haptics.warning();
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Voltar para a entrada"
              hitSlop={8}
            >
              <Feather
                name="chevron-left"
                size={24}
                color={colors.text.primary}
              />
            </Pressable>

            <View style={styles.card}>
              <Text style={styles.title}>Esqueci minha senha</Text>

              {step === "email" ? (
                <Animated.View
                  key="email"
                  entering={FadeIn.duration(motion.duration.base)}
                >
                  <Text style={styles.body}>
                    Informe o e-mail da sua conta. Vamos enviar um código para
                    você criar uma senha nova.
                  </Text>
                  <Input
                    label="E-mail"
                    placeholder="voce@email.com"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                  />
                  {error ? <Text style={styles.error}>{error}</Text> : null}
                  <Button
                    title="Enviar código"
                    onPress={handleSend}
                    loading={loading}
                  />
                </Animated.View>
              ) : (
                <Animated.View
                  key="code"
                  entering={FadeInRight.duration(motion.duration.base)}
                >
                  <Text style={styles.body}>
                    Se houver uma conta com{" "}
                    <Text style={styles.bold}>{email.trim()}</Text>, enviamos um
                    código. Confira também a caixa de spam.
                  </Text>
                  <Input
                    label="Código"
                    placeholder="Código do e-mail"
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    maxLength={10}
                  />
                  <Input
                    label="Senha nova"
                    placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                    value={password}
                    onChangeText={setPassword}
                    isPassword
                    autoComplete="new-password"
                  />
                  <Input
                    label="Repita a senha nova"
                    placeholder="Digite a senha de novo"
                    value={confirm}
                    onChangeText={setConfirm}
                    isPassword
                    autoComplete="new-password"
                  />
                  {error ? <Text style={styles.error}>{error}</Text> : null}
                  <Button
                    title="Trocar senha"
                    onPress={handleReset}
                    loading={loading}
                  />
                  <Pressable
                    onPress={handleSend}
                    disabled={cooldown > 0 || loading}
                    style={styles.resend}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[styles.link, cooldown > 0 && styles.linkDisabled]}
                    >
                      {cooldown > 0
                        ? `Reenviar código em ${cooldown} s`
                        : "Reenviar código"}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setStep("email");
                      setError(null);
                    }}
                    style={styles.resend}
                    accessibilityRole="button"
                  >
                    <Text style={styles.link}>Usar outro e-mail</Text>
                  </Pressable>
                </Animated.View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.xl,
    justifyContent: "center",
    alignItems: "center",
  },
  container: { width: "100%", maxWidth: 440 },
  backButton: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
    ...retroShadow.soft,
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    ...retroShadow.soft,
  },
  title: {
    ...typography.scale.title2,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  body: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  bold: {
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  error: {
    ...typography.scale.small,
    color: colors.semantic.error.text,
    marginBottom: spacing.md,
  },
  resend: { alignSelf: "center", marginTop: spacing.lg },
  link: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  linkDisabled: {
    color: colors.text.tertiary,
    textDecorationLine: "none",
  },
});
