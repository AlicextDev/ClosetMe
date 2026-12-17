import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { HelpButton } from "@/components/ui/HelpButton";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { TartanCard } from "@/components/ui/TartanCard";
import { CATEGORIES, COLORS, SEASONS, STYLES } from "@/constants";
import { useGarments } from "@/features/wardrobe/hooks/useGarments";
import {
  countActiveFilters,
  toggleValue,
} from "@/features/wardrobe/utils/garmentFilters";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type { Garment, GarmentCategory } from "@/types";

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

export default function WardrobeScreen() {
  const {
    garments,
    filteredGarments,
    loading,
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
      <Pressable
        key={key}
        onPress={onPress}
        style={[styles.chip, isActive && styles.chipActive]}
        accessibilityState={{ selected: isActive }}
      >
        {dot ? (
          <View style={[styles.colorDot, { backgroundColor: dot }]} />
        ) : null}
        <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  function renderEmpty() {
    if (error && garments.length === 0) {
      return (
        <View style={styles.emptyContainer}>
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
        </View>
      );
    }
    if (garments.length === 0) {
      return (
        <View style={styles.emptyContainer}>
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
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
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
      </View>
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
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{activeFilterCount}</Text>
              </View>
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
          <ScrollView
            style={styles.filterPanel}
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
        ) : null}

        {isFiltering && garments.length > 0 ? (
          <View style={styles.resultRow}>
            <Text style={styles.resultText}>
              {filteredGarments.length} de {garments.length} peça(s)
            </Text>
            <Pressable hitSlop={8} onPress={clearFilters}>
              <Text style={styles.linkButtonText}>Limpar</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && garments.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.text.primary} />
          </View>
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
            refreshing={loading}
            renderItem={({ item }) => {
              const hasValidPhoto =
                Boolean(item.photoUrl) && !failedImages[item.id];
              return (
                <Pressable
                  onPress={() => router.push(`/garment/${item.id}` as any)}
                  style={styles.cardPressable}
                >
                  <TartanCard>
                    <View style={styles.imageContainer}>
                      {hasValidPhoto ? (
                        <Image
                          source={{ uri: item.photoUrl }}
                          style={styles.image}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <MaterialCommunityIcons
                          name={getCategoryIcon(item.category)}
                          size={44}
                          color={colors.text.secondary}
                        />
                      )}
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.cardSubtitle} numberOfLines={1}>
                        {getGarmentSubtitle(item)}
                      </Text>
                    </View>
                  </TartanCard>
                </Pressable>
              );
            }}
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
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderRetro,
    marginRight: spacing.xs,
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
  chip: {
    flexDirection: "row",
    height: touchTargets.chip,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActive: {
    backgroundColor: colors.primary.default,
    ...retroShadow.soft,
  },
  chipText: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.text.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  cardPressable: {
    width: "48%",
  },
  imageContainer: {
    width: "100%",
    height: 136,
    backgroundColor: colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  cardInfo: {
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  cardTitle: {
    ...typography.scale.button,
    color: colors.text.primary,
  },
  cardSubtitle: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
});
