import { showAlert } from "@/lib/alert";
import { SkeletonList } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { COLORS, STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
} from "@/features/profile/services/preferencesService";
import { syncWeeklyNotification } from "@/features/notifications/weeklyNotification";
import {
  getTryOnConsent,
  setTryOnConsent,
} from "@/features/tryon/services/tryOnService";
import { toggleValue } from "@/features/wardrobe/utils/garmentFilters";
import { colors, radii, spacing, typography } from "@/theme";
import type { GarmentColor, UserPreferences } from "@/types";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Preferências pessoais usadas nas recomendações (RF14 / UC19). */
export default function PreferencesScreen() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tryOnConsent, setTryOnConsentState] = useState<Date | null>(null);

  useEffect(() => {
    if (!user) return;
    getTryOnConsent(user.uid)
      .then(setTryOnConsentState)
      .catch(() => {});
    getPreferences(user.uid)
      .then(setPrefs)
      .catch((err) => {
        console.warn("[ClosetMe] Erro ao carregar preferências:", err);
        showAlert("Erro", "Não foi possível carregar suas preferências.");
      })
      .finally(() => setLoading(false));
  }, [user]);

  // Uma cor marcada como favorita sai das evitadas, e vice-versa.
  function toggleFavoriteColor(color: GarmentColor) {
    setPrefs((p) => ({
      ...p,
      favoriteColors: toggleValue(p.favoriteColors, color),
      avoidedColors: p.avoidedColors.filter((c) => c !== color),
    }));
  }

  function toggleAvoidedColor(color: GarmentColor) {
    setPrefs((p) => ({
      ...p,
      avoidedColors: toggleValue(p.avoidedColors, color),
      favoriteColors: p.favoriteColors.filter((c) => c !== color),
    }));
  }

  async function handleRevokeConsent() {
    if (!user) return;
    try {
      await setTryOnConsent(user.uid, false);
      setTryOnConsentState(null);
    } catch {
      showAlert("Erro", "Não foi possível retirar a autorização.");
    }
  }

  async function handleSave() {
    if (!user) return;
    try {
      setSaving(true);
      await savePreferences(user.uid, prefs);
      const scheduled = await syncWeeklyNotification(
        prefs.weeklySuggestions,
        true,
      ).catch(() => false);
      if (prefs.weeklySuggestions && !scheduled && Platform.OS !== "web") {
        showAlert(
          "Notificações desligadas",
          "Os looks da semana continuam no app, mas para receber o aviso libere as notificações do ClosetMe nos ajustes do celular.",
        );
      }
      router.back();
    } catch (err) {
      console.warn("[ClosetMe] Erro ao salvar preferências:", err);
      showAlert("Erro ao salvar", "Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Preferências" helpTopic="preferences" />

        {loading ? (
          <SkeletonList count={4} rowHeight={88} />
        ) : (
          <>
            <Text style={styles.intro}>
              As sugestões de look dão prioridade ao que você gosta e deixam de
              lado as cores que você prefere evitar.
            </Text>

            <Text style={styles.label}>Estilos favoritos</Text>
            <View style={styles.chips}>
              {STYLES.map((st) => (
                <Chip
                  key={st.id}
                  label={st.label}
                  selected={prefs.favoriteStyles.includes(st.id)}
                  onPress={() =>
                    setPrefs((p) => ({
                      ...p,
                      favoriteStyles: toggleValue(p.favoriteStyles, st.id),
                    }))
                  }
                />
              ))}
            </View>

            <Text style={styles.label}>Cores favoritas</Text>
            <View style={styles.chips}>
              {COLORS.map((c) => (
                <Chip
                  key={c.id}
                  label={c.label}
                  dotColor={c.hex}
                  selected={prefs.favoriteColors.includes(c.id)}
                  onPress={() => toggleFavoriteColor(c.id)}
                />
              ))}
            </View>

            <Text style={styles.label}>Cores que prefiro evitar</Text>
            <View style={styles.chips}>
              {COLORS.map((c) => (
                <Chip
                  key={c.id}
                  label={c.label}
                  dotColor={c.hex}
                  selected={prefs.avoidedColors.includes(c.id)}
                  onPress={() => toggleAvoidedColor(c.id)}
                />
              ))}
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Looks da semana</Text>
                <Text style={styles.switchHelp}>
                  Receber um aviso toda segunda, às 9h, com os looks da semana.
                </Text>
              </View>
              <Switch
                value={prefs.weeklySuggestions}
                onValueChange={(v) =>
                  setPrefs((p) => ({ ...p, weeklySuggestions: v }))
                }
                trackColor={{ true: colors.primary.default }}
              />
            </View>

            <View style={[styles.switchRow, { marginTop: spacing.md }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>
                  Uso da imagem no provador
                </Text>
                <Text style={styles.switchHelp}>
                  {tryOnConsent
                    ? `Autorizado em ${tryOnConsent.toLocaleDateString("pt-BR")}.`
                    : "Não autorizado. O provador pede a autorização no primeiro uso."}
                </Text>
              </View>
              {tryOnConsent ? (
                <Text
                  style={styles.revoke}
                  onPress={handleRevokeConsent}
                  accessibilityRole="button"
                >
                  Retirar
                </Text>
              ) : null}
            </View>

            <Button
              title="Salvar preferências"
              onPress={handleSave}
              loading={saving}
              style={styles.save}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Sem alignItems: "center" aqui. Centralizar o pai deixava a área de
  // rolagem do tamanho do conteúdo: passava da tela (dava para arrastar
  // para os lados) ou encolhia (caixa de senha minúscula).
  outer: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  intro: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
  },
  label: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  switchTitle: { ...typography.scale.button, color: colors.text.primary },
  switchHelp: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  revoke: {
    ...typography.scale.small,
    color: colors.semantic.error.text,
    textDecorationLine: "underline",
    padding: spacing.sm,
  },
  save: { marginTop: spacing.xl },
});
