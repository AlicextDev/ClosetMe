import { Photo } from "@/components/ui/Photo";
import { SkeletonList } from "@/components/ui/Skeleton";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { TartanCard } from "@/components/ui/TartanCard";
import { STYLES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  generateWeeklyLooks,
  getWeekStart,
  getWeeklyOccasionLabel,
  WEEKDAY_LABELS,
  type WeeklyLook,
} from "@/features/outfits/services/weeklyLooksService";
import { listCustomOccasions } from "@/features/profile/services/occasionService";
import { getPreferences } from "@/features/profile/services/preferencesService";
import { listGarments } from "@/features/wardrobe/services/garmentService";
import {
  colors,
  motion,
  radii,
  spacing,
  staggerDelay,
  typography,
} from "@/theme";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Pressable3D } from "@/components/ui/Pressable3D";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function formatWeek(start: Date) {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  return `${fmt(start)} a ${fmt(end)}`;
}

/** Looks da semana, um para cada dia (RF25 / UC16). */
export default function WeeklyLooksScreen() {
  const { user } = useAuth();
  const [looks, setLooks] = useState<WeeklyLook[]>([]);
  const [garmentCount, setGarmentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7;

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      setError(false);
      Promise.all([
        listGarments(user.uid),
        getPreferences(user.uid),
        listCustomOccasions(user.uid),
      ])
        .then(([garments, prefs, occasions]) => {
          if (!active) return;
          setGarmentCount(garments.length);
          setLooks(generateWeeklyLooks(user.uid, garments, prefs, occasions));
        })
        .catch((err) => {
          console.warn("[ClosetMe] Erro ao montar looks da semana:", err);
          if (active) setError(true);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [user]),
  );

  function openLook(look: WeeklyLook) {
    router.push({
      pathname: "/outfit/suggestion",
      params: {
        occasion: look.occasion,
        occasionName: look.occasionName ?? "",
        customOccasionId: look.customOccasionId ?? "",
        style: look.style,
        garmentIds: look.garments.map((g) => g.id).join(","),
      },
    });
  }

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Looks da semana" helpTopic="weekly" />
        <Text style={styles.subtitle}>
          Semana de {formatWeek(getWeekStart(today))}. Toque em um look para ver
          e salvar.
        </Text>

        {loading ? (
          <SkeletonList count={7} rowHeight={84} />
        ) : error ? (
          <Text style={styles.empty}>
            Não foi possível montar os looks. Verifique sua conexão e tente de
            novo.
          </Text>
        ) : looks.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons
              name="hanger"
              size={48}
              color={colors.text.secondary}
            />
            <Text style={styles.empty}>
              {garmentCount === 0
                ? "Cadastre suas peças para receber looks toda semana."
                : "Ainda não há peças suficientes para montar looks. Um look precisa de calçado e de peça inteira ou parte de cima + parte de baixo no mesmo estilo."}
            </Text>
          </View>
        ) : (
          looks.map((look, index) => {
            const styleLabel =
              STYLES.find((s) => s.id === look.style)?.label ?? look.style;
            const isToday = look.day === todayIndex;
            return (
              <Animated.View
                key={look.day}
                entering={FadeInDown.delay(staggerDelay(index))
                  .springify()
                  .damping(motion.spring.gentle.damping)
                  .stiffness(motion.spring.gentle.stiffness)}
                style={styles.lookPressable}
              >
                <Pressable3D
                  flat
                  borderRadius={radii.card}
                  onPress={() => openLook(look)}
                  accessibilityLabel={`Look de ${WEEKDAY_LABELS[look.day]}`}
                >
                  <TartanCard
                    padding={6}
                    style={isToday ? styles.todayCard : undefined}
                  >
                    <View style={styles.lookCard}>
                      <View style={styles.lookHeader}>
                        <Text style={styles.day}>
                          {WEEKDAY_LABELS[look.day]}
                          {isToday ? " · hoje" : ""}
                        </Text>
                        <Text style={styles.meta}>
                          {getWeeklyOccasionLabel(look)} · {styleLabel}
                        </Text>
                      </View>
                      <View style={styles.thumbs}>
                        {look.garments.map((g) => (
                          <View key={g.id} style={styles.thumb}>
                            {g.photoUrl ? (
                              <Photo
                                source={{ uri: g.photoUrl }}
                                style={styles.thumbImage}
                              />
                            ) : (
                              <MaterialCommunityIcons
                                name="hanger"
                                size={24}
                                color={colors.text.secondary}
                              />
                            )}
                          </View>
                        ))}
                        <Feather
                          name="chevron-right"
                          size={20}
                          color={colors.text.secondary}
                          style={{ marginLeft: "auto" }}
                        />
                      </View>
                    </View>
                  </TartanCard>
                </Pressable3D>
              </Animated.View>
            );
          })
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
  subtitle: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
  },
  emptyBox: { alignItems: "center", gap: spacing.md, marginTop: spacing.xl },
  empty: {
    ...typography.scale.small,
    color: colors.text.secondary,
    textAlign: "center",
  },
  lookPressable: { marginBottom: spacing.lg },
  todayCard: { backgroundColor: colors.primary.default },
  lookCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  lookHeader: { marginBottom: spacing.sm },
  day: { ...typography.scale.title3, color: colors.text.primary },
  meta: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  thumbs: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  thumbImage: { width: "100%", height: "100%" },
});
