import { TartanCard } from "@/components/ui/TartanCard";
import { CATEGORIES, COLORS, SEASONS, STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  checkGarmentDeletionImpact,
  deleteGarmentWithCascade,
  getGarmentById,
} from "@/features/wardrobe/services/garmentService";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type { Garment, GarmentCategory } from "@/types";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

function getCategoryIcon(cat: GarmentCategory): any {
  switch (cat) {
    case "top":
      return "tshirt-crew-outline";
    case "shoes":
      return "shoe-sneaker";
    case "accessory":
      return "bag-personal-outline";
    default:
      return "hanger";
  }
}

export default function GarmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [garment, setGarment] = useState<Garment | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Recarrega ao voltar para a tela, para mostrar o que foi editado.
  useFocusEffect(
    useCallback(() => {
      if (!id || !user) return;
      let active = true;
      getGarmentById(user.uid, id)
        .then((item) => {
          if (!active) return;
          setGarment(item);
          setImageError(false);
        })
        .catch((err) => console.warn("[ClosetMe] Erro ao carregar peça:", err))
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [id, user]),
  );

  async function handleDelete() {
    if (!id || !user) return;

    try {
      setDeleting(true);

      let message =
        "Tem certeza que deseja excluir esta peça do seu guarda-roupa?";
      try {
        const impact = await checkGarmentDeletionImpact(user.uid, id);
        if (impact.affectedCount > 0) {
          message =
            `Esta peça está presente em ${impact.affectedCount} look(s) salvo(s):\n\n` +
            `• ${impact.updatedCount} look(s) serão atualizados.\n` +
            `• ${impact.deletedCount} look(s) serão apagados por ficarem incompletos.\n\n` +
            `Deseja confirmar a exclusão?`;
        }
      } catch {
        // Segue com a pergunta básica
      }

      if (Platform.OS === "web") {
        const confirmed = window.confirm(message);
        if (confirmed) {
          await deleteGarmentWithCascade(user.uid, id);
          router.back();
        }
        return;
      }

      Alert.alert("Excluir peça", message, [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteGarmentWithCascade(user.uid, id);
              router.back();
            } catch {
              Alert.alert("Erro", "Não foi possível excluir a peça.");
            }
          },
        },
      ]);
    } catch {
      if (Platform.OS === "web") {
        if (window.confirm("Deseja excluir esta peça?")) {
          await deleteGarmentWithCascade(user.uid, id);
          router.back();
        }
      }
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.text.primary} />
      </View>
    );
  }

  if (!garment) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Peça não encontrada.</Text>
        <Pressable onPress={() => router.back()} style={styles.backLink}>
          <Text style={styles.backLinkText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const categoryLabel =
    CATEGORIES.find((c) => c.id === garment.category)?.label ||
    garment.category;
  const colorLabel =
    COLORS.find((c) => c.id === garment.color)?.label || garment.color;
  const seasonLabel =
    SEASONS.find((s) => s.id === garment.season)?.label || garment.season;
  const stylesLabel = garment.styles
    .map((s) => STYLES.find((st) => st.id === s)?.label || s)
    .join(", ");

  const hasValidPhoto = Boolean(garment.photoUrl) && !imageError;

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            hitSlop={12}
            onPress={() => router.back()}
            style={styles.circleBtn}
          >
            <Feather
              name="chevron-left"
              size={24}
              color={colors.text.primary}
            />
          </Pressable>
          <View style={styles.headerActions}>
            <Pressable
              hitSlop={12}
              onPress={() => router.push(`/garment/edit/${garment.id}` as any)}
              disabled={deleting}
              style={styles.circleBtn}
              accessibilityLabel="Editar peça"
            >
              <Feather name="edit-2" size={20} color={colors.text.primary} />
            </Pressable>
            <Pressable
              hitSlop={12}
              onPress={handleDelete}
              disabled={deleting}
              style={styles.deleteBtn}
              accessibilityLabel="Excluir peça"
            >
              {deleting ? (
                <ActivityIndicator
                  size="small"
                  color={colors.semantic.error.text}
                />
              ) : (
                <Feather name="trash-2" size={20} color={colors.text.primary} />
              )}
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <TartanCard style={styles.heroCard} padding={10}>
            <View style={styles.imageBox}>
              {hasValidPhoto ? (
                <Image
                  source={{ uri: garment.photoUrl }}
                  style={styles.image}
                  onError={() => setImageError(true)}
                />
              ) : (
                <MaterialCommunityIcons
                  name={getCategoryIcon(garment.category)}
                  size={80}
                  color={colors.text.secondary}
                />
              )}
            </View>
          </TartanCard>

          <Text style={styles.garmentTitle}>{garment.name}</Text>
          <Text style={styles.categorySubtitle}>{categoryLabel}</Text>

          <View style={styles.attributesCard}>
            <View style={styles.attributeRow}>
              <Text style={styles.attributeName}>Cor</Text>
              <Text style={styles.attributeValue}>{colorLabel}</Text>
            </View>

            {garment.size ? (
              <View style={styles.attributeRow}>
                <Text style={styles.attributeName}>Tamanho</Text>
                <Text style={styles.attributeValue}>{garment.size}</Text>
              </View>
            ) : null}

            <View style={styles.attributeRow}>
              <Text style={styles.attributeName}>Estilo</Text>
              <Text style={styles.attributeValue}>{stylesLabel}</Text>
            </View>

            <View style={[styles.attributeRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.attributeName}>Estação</Text>
              <Text style={styles.attributeValue}>{seasonLabel}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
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
    paddingTop: spacing.xxxl,
  },
  loadingContainer: {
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.lg,
  },
  circleBtn: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    ...retroShadow.soft,
  },
  headerActions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  deleteBtn: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.accent.default,
    ...retroShadow.soft,
  },
  scrollContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.huge,
  },
  heroCard: {
    marginBottom: spacing.xl,
  },
  imageBox: {
    width: "100%",
    height: 260,
    backgroundColor: colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  garmentTitle: {
    ...typography.scale.title1,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  categorySubtitle: {
    ...typography.scale.body,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
  },
  attributesCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    paddingHorizontal: spacing.lg,
    ...retroShadow.soft,
  },
  attributeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  attributeName: {
    ...typography.scale.body,
    color: colors.text.secondary,
  },
  attributeValue: {
    ...typography.scale.button,
    color: colors.text.primary,
  },
});
