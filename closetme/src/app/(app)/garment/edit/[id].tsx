import { useAuth } from "@/features/auth/hooks/useAuth";
import { GarmentForm } from "@/features/wardrobe/components/GarmentForm";
import {
  getGarmentById,
  updateGarment,
} from "@/features/wardrobe/services/garmentService";
import { colors, spacing, typography } from "@/theme";
import type { Garment } from "@/types";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditGarmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [garment, setGarment] = useState<Garment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !user) return;
    getGarmentById(user.uid, id)
      .then(setGarment)
      .catch((err) => console.warn("[ClosetMe] Erro ao carregar peça:", err))
      .finally(() => setLoading(false));
  }, [id, user]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text.primary} />
      </View>
    );
  }

  if (!garment || !user) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Peça não encontrada.</Text>
        <Pressable onPress={() => router.back()} style={styles.backLink}>
          <Text style={styles.backLinkText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <GarmentForm
      title="Editar peça"
      submitLabel="Salvar alterações"
      initialValues={{
        name: garment.name,
        category: garment.category,
        color: garment.color,
        styles: garment.styles,
        season: garment.season,
        size: garment.size,
      }}
      initialPhotoUrl={garment.photoUrl}
      autoFillFromPhoto={false}
      onSubmit={async (data, photo) => {
        await updateGarment(user.uid, garment, data, photo);
        router.back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  errorText: {
    ...typography.scale.body,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  backLink: {
    padding: spacing.md,
  },
  backLinkText: {
    ...typography.scale.button,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
});
