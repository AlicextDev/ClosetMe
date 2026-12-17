import { SkeletonList } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  createCustomOccasion,
  deleteCustomOccasion,
  listCustomOccasions,
  updateCustomOccasion,
} from "@/features/profile/services/occasionService";
import { toggleValue } from "@/features/wardrobe/utils/garmentFilters";
import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import type { CustomOccasion, GarmentStyle } from "@/types";
import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    { text: "Excluir", style: "destructive", onPress: onConfirm },
  ]);
}

function showMessage(title: string, message: string) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

/** Criar, editar e excluir ocasiões personalizadas (RF19 / UC20). */
export default function OccasionsScreen() {
  const { user } = useAuth();
  const [occasions, setOccasions] = useState<CustomOccasion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [styles_, setStyles] = useState<GarmentStyle[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    listCustomOccasions(user.uid)
      .then(setOccasions)
      .catch((err) => {
        console.warn("[ClosetMe] Erro ao carregar ocasiões:", err);
        showMessage("Erro", "Não foi possível carregar suas ocasiões.");
      })
      .finally(() => setLoading(false));
  }, [user]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setStyles([]);
  }

  function startEdit(occ: CustomOccasion) {
    setEditingId(occ.id);
    setName(occ.name);
    setStyles(occ.styles);
  }

  async function handleSave() {
    if (!user) return;
    if (!name.trim()) {
      showMessage("Nome obrigatório", "Dê um nome para a ocasião.");
      return;
    }
    if (styles_.length === 0) {
      showMessage(
        "Estilo obrigatório",
        "Escolha pelo menos um estilo que combine com a ocasião.",
      );
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        const updated = await updateCustomOccasion(
          user.uid,
          editingId,
          name,
          styles_,
        );
        setOccasions((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o)),
        );
      } else {
        const created = await createCustomOccasion(user.uid, name, styles_);
        setOccasions((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
        );
      }
      resetForm();
    } catch (err: any) {
      showMessage("Erro ao salvar", err?.message ?? "Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(occ: CustomOccasion) {
    if (!user) return;
    confirmAction(
      "Excluir ocasião",
      `Excluir "${occ.name}"? Os looks salvos com ela continuam na sua lista.`,
      async () => {
        try {
          await deleteCustomOccasion(user.uid, occ.id);
          setOccasions((prev) => prev.filter((o) => o.id !== occ.id));
          if (editingId === occ.id) resetForm();
        } catch {
          showMessage("Erro", "Não foi possível excluir a ocasião.");
        }
      },
    );
  }

  const styleLabels = (list: GarmentStyle[]) =>
    list.map((s) => STYLES.find((st) => st.id === s)?.label ?? s).join(", ");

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
          <ScreenHeader title="Minhas ocasiões" helpTopic="occasions" />

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editingId ? "Editar ocasião" : "Nova ocasião"}
            </Text>
            <Input
              label="Nome"
              placeholder="Ex.: Academia, Festa, Entrevista"
              value={name}
              onChangeText={setName}
              maxLength={40}
            />
            <Text style={styles.label}>Estilos que combinam</Text>
            <View style={styles.chips}>
              {STYLES.map((st) => (
                <Chip
                  key={st.id}
                  label={st.label}
                  selected={styles_.includes(st.id)}
                  onPress={() => setStyles((prev) => toggleValue(prev, st.id))}
                />
              ))}
            </View>
            <Button
              title={editingId ? "Salvar alterações" : "Criar ocasião"}
              onPress={handleSave}
              loading={saving}
            />
            {editingId ? (
              <Pressable onPress={resetForm} style={styles.cancelLink}>
                <Text style={styles.cancelText}>Cancelar edição</Text>
              </Pressable>
            ) : null}
          </View>

          {loading ? (
            <SkeletonList count={3} rowHeight={64} />
          ) : occasions.length === 0 ? (
            <Text style={styles.empty}>
              Você ainda não criou ocasiões. As que criar aparecem em “Pedir
              look”.
            </Text>
          ) : (
            occasions.map((occ) => (
              <View key={occ.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{occ.name}</Text>
                  <Text style={styles.rowSubtitle}>
                    {styleLabels(occ.styles)}
                  </Text>
                </View>
                <Pressable
                  hitSlop={8}
                  onPress={() => startEdit(occ)}
                  style={styles.iconButton}
                  accessibilityLabel={`Editar ${occ.name}`}
                >
                  <Feather
                    name="edit-2"
                    size={18}
                    color={colors.text.primary}
                  />
                </Pressable>
                <Pressable
                  hitSlop={8}
                  onPress={() => handleDelete(occ)}
                  style={styles.iconButton}
                  accessibilityLabel={`Excluir ${occ.name}`}
                >
                  <Feather
                    name="trash-2"
                    size={18}
                    color={colors.semantic.error.text}
                  />
                </Pressable>
              </View>
            ))
          )}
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
  formCard: {
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    marginBottom: spacing.xl,
    ...retroShadow.soft,
  },
  formTitle: {
    ...typography.scale.title3,
    color: colors.text.primary,
    marginBottom: spacing.md,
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
    marginBottom: spacing.lg,
  },
  cancelLink: { alignSelf: "center", padding: spacing.md },
  cancelText: {
    ...typography.scale.small,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  empty: {
    ...typography.scale.small,
    color: colors.text.secondary,
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  rowTitle: { ...typography.scale.button, color: colors.text.primary },
  rowSubtitle: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  iconButton: { padding: spacing.sm },
});
