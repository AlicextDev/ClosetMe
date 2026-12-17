import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/ui/Button";
import { SkeletonList } from "@/components/ui/Skeleton";
import { HeartBurst } from "@/features/outfits/components/HeartBurst";
import { haptics } from "@/lib/haptics";
import { TartanCard } from "@/components/ui/TartanCard";
import { CATEGORIES, STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  getOutfitOccasionLabel,
  saveOutfit,
} from "@/features/outfits/services/outfitService";
import { getGarmentById } from "@/features/wardrobe/services/garmentService";
import {
  colors,
  motion,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type { Garment, GarmentCategory, GarmentStyle, Occasion } from "@/types";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import Animated, { FadeInUp, ZoomIn } from "react-native-reanimated";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const CATEGORY_ORDER: Record<GarmentCategory, number> = {
  one_piece: 1,
  top: 2,
  bottom: 3,
  shoes: 4,
  accessory: 5,
};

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

function AnimatedOutfitItem({
  garment,
  index,
  hasError,
  onImageError,
}: {
  garment: Garment;
  index: number;
  hasError: boolean;
  onImageError: () => void;
}) {
  const catLabel =
    CATEGORIES.find((c) => c.id === garment.category)?.label ||
    garment.category;
  const hasValidPhoto = Boolean(garment.photoUrl) && !hasError;

  return (
    <Animated.View
      entering={FadeInUp.delay(index * 120)
        .springify()
        .damping(motion.spring.bouncy.damping)
        .stiffness(motion.spring.bouncy.stiffness)}
    >
      <TartanCard padding={6}>
        <View style={styles.garmentRowContent}>
          <View style={styles.garmentThumbnail}>
            {hasValidPhoto ? (
              <Photo
                source={{ uri: garment.photoUrl }}
                style={styles.image}
                onError={onImageError}
              />
            ) : (
              <MaterialCommunityIcons
                name={getCategoryIcon(garment.category)}
                size={36}
                color={colors.text.secondary}
              />
            )}
          </View>
          <View style={styles.garmentDetails}>
            <Text style={styles.stepIndex}>
              Passo {index + 1} · {catLabel}
            </Text>
            <Text style={styles.garmentName}>{garment.name}</Text>
          </View>
        </View>
      </TartanCard>
    </Animated.View>
  );
}

export default function OutfitSuggestionScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    occasion: Occasion | "custom";
    occasionName?: string;
    customOccasionId?: string;
    style: GarmentStyle;
    garmentIds: string;
    /** "1" quando a tela foi aberta a partir de um look já salvo. */
    alreadySaved?: string;
  }>();

  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(params.alreadySaved === "1");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showBurst, setShowBurst] = useState(false);
  const hideBurst = useCallback(() => setShowBurst(false), []);

  useEffect(() => {
    async function loadGarments() {
      if (!params.garmentIds || !user) return;
      const ids = params.garmentIds.split(",");

      try {
        const list: Garment[] = [];
        for (const id of ids) {
          const item = await getGarmentById(user.uid, id);
          if (item) list.push(item);
        }

        list.sort(
          (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category],
        );
        setGarments(list);
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }

    loadGarments();
  }, [params.garmentIds, user]);

  async function handleSaveOutfit() {
    if (saved) {
      if (Platform.OS === "web") {
        window.alert("Este look já está salvo nos seus favoritos.");
      } else {
        Alert.alert(
          "Look já salvo",
          "Este look já está na sua lista de favoritos.",
        );
      }
      return;
    }

    if (!user) return;

    try {
      setSaving(true);
      await saveOutfit(user.uid, {
        occasion:
          params.occasion && params.occasion !== "custom"
            ? params.occasion
            : "work",
        customOccasionId: params.customOccasionId || undefined,
        style: params.style || "casual",
        garmentIds: params.garmentIds ? params.garmentIds.split(",") : [],
      });
      setSaved(true);
      setShowBurst(true);
      haptics.success();
    } catch (err) {
      console.warn("[ClosetMe] Erro ao salvar look:", err);
      if (Platform.OS === "web") {
        window.alert("Não foi possível salvar o look. Tente novamente.");
      } else {
        Alert.alert(
          "Erro ao salvar",
          "Não foi possível salvar o look. Tente novamente.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const occasionLabel = getOutfitOccasionLabel({
    occasion: params.occasion || "work",
    occasionName: params.occasionName,
  });
  const styleLabel =
    STYLES.find((s) => s.id === params.style)?.label || params.style;

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            hitSlop={12}
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Feather
              name="chevron-left"
              size={24}
              color={colors.text.primary}
            />
          </Pressable>
          {/* @ts-ignore */}
          <Text style={styles.title} translate="no">
            Look sugerido
          </Text>
          <View style={{ width: 42 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.badgesRow}>
            <Animated.View
              entering={ZoomIn.springify().damping(
                motion.spring.bouncy.damping,
              )}
              style={styles.badgePrimary}
            >
              <Text style={styles.badgeText}>{occasionLabel}</Text>
            </Animated.View>
            <Animated.View
              entering={ZoomIn.delay(motion.stagger * 2)
                .springify()
                .damping(motion.spring.bouncy.damping)}
              style={styles.badgeSecondary}
            >
              <Text style={styles.badgeText}>{styleLabel}</Text>
            </Animated.View>
          </View>

          <View style={styles.verticalOutfitStack}>
            {loading ? (
              <SkeletonList count={3} rowHeight={104} />
            ) : (
              garments.map((g, index) => (
                <AnimatedOutfitItem
                  key={g.id}
                  garment={g}
                  index={index}
                  hasError={Boolean(failedImages[g.id])}
                  onImageError={() =>
                    setFailedImages((prev) => ({ ...prev, [g.id]: true }))
                  }
                />
              ))
            )}
          </View>

          <View style={styles.explanationCard}>
            <MaterialCommunityIcons
              name="creation"
              size={22}
              color={colors.text.primary}
              style={styles.explanationIcon}
            />
            <Text style={styles.explanationText}>
              Combinação feita com as suas peças, pensando na ocasião e no
              estilo que você escolheu.
            </Text>
          </View>

          <Button
            title={saved ? "✓ Look salvo com sucesso" : "Salvar look"}
            onPress={handleSaveOutfit}
            loading={saving}
            style={styles.saveButton}
          />
          <Button
            title="Provar este look"
            variant="secondary"
            icon="human-handsup"
            onPress={() =>
              router.push({
                pathname: "/tryon" as any,
                params: { garmentIds: params.garmentIds ?? "" },
              })
            }
            style={styles.tryOnButton}
          />
        </ScrollView>
        {showBurst ? <HeartBurst onDone={hideBurst} /> : null}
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
    paddingTop: spacing.huge,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.lg,
  },
  backButton: {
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
  title: {
    ...typography.scale.title2,
    color: colors.text.primary,
  },
  scrollContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.huge,
  },
  badgesRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  badgePrimary: {
    backgroundColor: colors.primary.default,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  badgeSecondary: {
    backgroundColor: colors.accent.default,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  badgeText: {
    ...typography.scale.caption,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  verticalOutfitStack: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  garmentRowContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
  },
  garmentThumbnail: {
    width: 76,
    height: 76,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginRight: spacing.lg,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  garmentDetails: {
    flex: 1,
  },
  stepIndex: {
    ...typography.scale.caption,
    fontFamily: typography.fontFamily.button,
    color: colors.text.secondary,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  garmentName: {
    ...typography.scale.title3,
    color: colors.text.primary,
  },
  explanationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    padding: spacing.lg,
    marginBottom: spacing.xxl,
  },
  explanationIcon: {
    marginRight: spacing.md,
  },
  explanationText: {
    flex: 1,
    ...typography.scale.small,
    color: colors.text.primary,
    lineHeight: 20,
  },
  tryOnButton: {
    marginTop: spacing.md,
  },
  saveButton: {
    marginTop: spacing.sm,
  },
});
