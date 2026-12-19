import { SkeletonGarmentGrid } from "@/components/ui/Skeleton";
import React, { useEffect, useState } from "react";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Chip } from "@/components/ui/Chip";
import { HelpButton } from "@/components/ui/HelpButton";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { CATEGORIES, COLORS, SEASONS, STYLES } from "@/constants";
import { GarmentCard } from "@/features/wardrobe/components/GarmentCard";
import { useGarments } from "@/features/wardrobe/hooks/useGarments";
import {
  countActiveFilters,
  toggleValue,
} from "@/features/wardrobe/utils/garmentFilters";
import {
  colors,
  motion,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type { Garment } from "@/types";

export default function WardrobeScreen() {
  const {
    garments,
    filteredGarments,
    loading,
    refreshing,
    error,
    search,
    setSearch,
    filters,
    setFilters,
    clearFilters,
    refreshGarments,
  } = useGarments();

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showFilters, setShowFilters] = useState(false);
  // A cascata de entrada só acontece na primeira carga; depois, peças que
  // voltam ao filtrar ou ao rolar entram sem atraso.
  const [cascade, setCascade] = useState(true);
  const hasGarments = garments.length > 0;

  useEffect(() => {
    if (!hasGarments) return;
    const timer = setTimeout(() => setCascade(false), 900);
    return () => clearTimeout(timer);
  }, [hasGarments]);

  const activeFilterCount = countActiveFilters(filters);
  const isFiltering = activeFilterCount > 0 || search.trim().length > 0;

  function getGarmentSubtitle(garment: Garment) {
    const colorLabel =
      COLORS.find((c) => c.id === garment.color)?.label || garment.color;
    const seasonLabel =
      SEASONS.find((s) => s.id === garment.season)?.label || garment.season;
    return [colorLabel, garment.size, seasonLabel].filter(Boolean).join(" · ");
  }

  function renderChip(
    label: string,
    isActive: boolean,
    onPress: () => void,
    key: string,
    dot?: string,
  ) {
    return (
      <Chip
        key={key}
        label={label}
        selected={isActive}
        onPress={onPress}
        dotColor={dot}
      />
    );
  }

  function renderEmpty() {
    if (error && garments.length === 0) {
      return (
        <Animated.View
          entering={FadeIn.duration(motion.duration.base)}
          style={styles.emptyContainer}
        >
          <Feather
            name="wifi-off"
            size={48}
            color={colors.text.secondary}
            style={{ marginBottom: spacing.md }}
          />
          <Text style={styles.emptyTitle}>Não foi possível carregar</Text>
          <Text style={styles.emptySubtitle}>
            Verifique sua conexão e puxe a tela para tentar de novo.
          </Text>
          <Pressable onPress={refreshGarments} style={styles.linkButton}>
            <Text style={styles.linkButtonText}>Tentar de novo</Text>
          </Pressable>
        </Animated.View>
      );
    }
    if (garments.length === 0) {
      return (
        <Animated.View
          entering={FadeIn.duration(motion.duration.base)}
          style={styles.emptyContainer}
        >
          <MaterialCommunityIcons
            name="hanger"
            size={64}
            color={colors.text.secondary}
            style={{ marginBottom: spacing.md }}
          />
          <Text style={styles.emptyTitle}>Seu guarda-roupa está vazio</Text>
          <Text style={styles.emptySubtitle}>
            Toque no botão + acima para cadastrar sua primeira peça.
          </Text>
        </Animated.View>
      );
    }
    return (
      <Animated.View
        entering={FadeIn.duration(motion.duration.base)}
        style={styles.emptyContainer}
      >
        <Feather
          name="search"
          size={48}
          color={colors.text.secondary}
          style={{ marginBottom: spacing.md }}
        />
        <Text style={styles.emptyTitle}>Nenhuma peça encontrada</Text>
        <Text style={styles.emptySubtitle}>
          Tente outra busca ou remova alguns filtros.
        </Text>
        <Pressable onPress={clearFilters} style={styles.linkButton}>
          <Text style={styles.linkButtonText}>Limpar busca e filtros</Text>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <SafeAreaView style={styles.outerContainer} edges={["top"]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Minhas peças</Text>
          <View style={styles.headerActions}>
            <HelpButton topic="wardrobe" />
            <Pressable
              hitSlop={8}
              onPress={() => router.push("/garment/new" as any)}
              style={styles.addButton}
              accessibilityLabel="Cadastrar peça"
            >
              <Feather name="plus" size={24} color={colors.text.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={18} color={colors.text.tertiary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar pelo nome"
              placeholderTextColor={colors.text.tertiary}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search.length > 0 ? (
              <Pressable
                hitSlop={8}
                onPress={() => setSearch("")}
                accessibilityLabel="Limpar busca"
              >
                <Feather name="x" size={18} color={colors.text.secondary} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            style={[
              styles.filterButton,
              (showFilters || activeFilterCount > 0) && styles.chipActive,
            ]}
            accessibilityLabel="Filtros"
          >
            <Feather name="sliders" size={18} color={colors.text.primary} />
            {activeFilterCount > 0 ? (
              <Animated.View
                key={activeFilterCount}
                entering={ZoomIn.springify()
                  .damping(motion.spring.bouncy.damping)
                  .stiffness(motion.spring.bouncy.stiffness)}
                exiting={FadeOut.duration(motion.duration.fast)}
                style={styles.badge}
              >
                <Text style={styles.badgeText}>{activeFilterCount}</Text>
              </Animated.View>
            ) : null}
          </Pressable>
        </View>

        <View style={styles.chipsWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
            keyboardShouldPersistTaps="handled"
          >
            {renderChip(
              "Todas",
              filters.categories.length === 0,
              () => setFilters((f) => ({ ...f, categories: [] })),
              "all",
            )}
            {CATEGORIES.map((cat) =>
              renderChip(
                cat.label,
                filters.categories.includes(cat.id),
                () =>
                  setFilters((f) => ({
                    ...f,
                    categories: toggleValue(f.categories, cat.id),
                  })),
                cat.id,
              ),
            )}
          </ScrollView>
        </View>

        {showFilters ? (
          <Animated.View
            entering={FadeInDown.duration(motion.duration.base)}
            exiting={FadeOutUp.duration(motion.duration.fast)}
            style={styles.filterPanel}
          >
            <ScrollView
              contentContainerStyle={styles.filterPanelContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.filterLabel}>Cor</Text>
              <View style={styles.filterChips}>
                {COLORS.map((c) =>
                  renderChip(
                    c.label,
                    filters.colors.includes(c.id),
                    () =>
                      setFilters((f) => ({
                        ...f,
                        colors: toggleValue(f.colors, c.id),
                      })),
                    c.id,
                    c.hex,
                  ),
                )}
              </View>
              <Text style={styles.filterLabel}>Estilo</Text>
              <View style={styles.filterChips}>
                {STYLES.map((st) =>
                  renderChip(
                    st.label,
                    filters.styles.includes(st.id),
                    () =>
                      setFilters((f) => ({
                        ...f,
                        styles: toggleValue(f.styles, st.id),
                      })),
                    st.id,
                  ),
                )}
              </View>
              <Text style={styles.filterLabel}>Estação</Text>
              <View style={styles.filterChips}>
                {SEASONS.filter((se) => se.id !== "all_year").map((se) =>
                  renderChip(
                    se.label,
                    filters.seasons.includes(se.id),
                    () =>
                      setFilters((f) => ({
                        ...f,
                        seasons: toggleValue(f.seasons, se.id),
                      })),
                    se.id,
                  ),
                )}
              </View>
              <Text style={styles.filterHint}>
                Peças de “Todo ano” aparecem em qualquer estação.
              </Text>
            </ScrollView>
          </Animated.View>
        ) : null}

        {isFiltering && garments.length > 0 ? (
          <Animated.View
            entering={FadeIn.duration(motion.duration.fast)}
            exiting={FadeOut.duration(motion.duration.fast)}
            layout={LinearTransition.duration(motion.duration.base)}
            style={styles.resultRow}
          >
            <Text style={styles.resultText}>
              {filteredGarments.length} de {garments.length} peça(s)
            </Text>
            <Pressable hitSlop={8} onPress={clearFilters}>
              <Text style={styles.linkButtonText}>Limpar</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        {loading && garments.length === 0 ? (
          <SkeletonGarmentGrid />
        ) : filteredGarments.length === 0 ? (
          renderEmpty()
        ) : (
          <FlatList
            data={filteredGarments}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onRefresh={refreshGarments}
            refreshing={refreshing}
            renderItem={({ item, index }) => (
              <GarmentCard
                name={item.name}
                subtitle={getGarmentSubtitle(item)}
                category={item.category}
                photoUrl={
                  item.photoUrl && !failedImages[item.id]
                    ? item.photoUrl
                    : undefined
                }
                index={index}
                cascade={cascade}
                onPress={() => router.push(`/garment/${item.id}` as any)}
                onPhotoError={() =>
                  setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                }
              />
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  outerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 500,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.scale.title1,
    color: colors.text.primary,
  },
  addButton: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    backgroundColor: colors.primary.default,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
    ...retroShadow.soft,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.md,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: touchTargets.chip,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    ...typography.scale.small,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  filterButton: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: radii.full,
    backgroundColor: colors.accent.default,
    borderWidth: 1,
    borderColor: colors.borderRetro,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    ...typography.scale.caption,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
    lineHeight: 14,
  },
  chipsWrapper: {
    marginBottom: spacing.md,
  },
  filterPanel: {
    maxHeight: 260,
    overflow: "hidden",
    marginHorizontal: spacing.screenPadding,
    marginBottom: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  filterPanelContent: {
    padding: spacing.md,
  },
  filterLabel: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  filterChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterHint: {
    ...typography.scale.caption,
    color: colors.text.secondary,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.md,
  },
  resultText: {
    ...typography.scale.caption,
    color: colors.text.secondary,
  },
  linkButton: {
    marginTop: spacing.md,
    padding: spacing.sm,
  },
  linkButtonText: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  chipsScroll: {
    paddingHorizontal: spacing.screenPadding,
    gap: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.primary.default,
    ...retroShadow.soft,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xxxl,
  },
  emptyTitle: {
    ...typography.scale.title3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.scale.small,
    color: colors.text.secondary,
    textAlign: "center",
  },
  listContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.xxl,
  },
  columnWrapper: {
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
});
