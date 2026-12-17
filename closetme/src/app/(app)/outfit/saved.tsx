import { Photo } from '@/components/ui/Photo';
import { SkeletonGarmentGrid } from '@/components/ui/Skeleton';
import React, { useCallback, useState } from 'react';
import Animated, { FadeInDown, LinearTransition, ZoomOut } from 'react-native-reanimated';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { TartanCard } from '@/components/ui/TartanCard';
import { STYLES } from '@/constants';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  deleteSavedOutfit,
  getOutfitOccasionLabel,
  listSavedOutfits,
} from '@/features/outfits/services/outfitService';
import { listGarments } from '@/features/wardrobe/services/garmentService';
import {
  colors,
  motion,
  radii,
  retroShadow,
  spacing,
  staggerDelay,
  touchTargets,
  typography,
} from '@/theme';
import type { Garment, GarmentCategory, Outfit } from '@/types';

const CATEGORY_ORDER: Record<GarmentCategory, number> = {
  one_piece: 1,
  top: 2,
  bottom: 3,
  shoes: 4,
  accessory: 5,
};

function getCategoryIcon(cat: GarmentCategory): any {
  switch (cat) {
    case 'top':
      return 'tshirt-crew-outline';
    case 'shoes':
      return 'shoe-sneaker';
    case 'accessory':
      return 'bag-personal-outline';
    default:
      return 'hanger';
  }
}

export default function SavedOutfitsScreen() {
  const { user } = useAuth();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [garmentsMap, setGarmentsMap] = useState<Record<string, Garment>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function load() {
        if (!user) return;
        try {
          setLoading(true);
          const [outfitsData, garmentsData] = await Promise.all([
            listSavedOutfits(user.uid),
            listGarments(user.uid),
          ]);

          if (!isActive) return;

          const map: Record<string, Garment> = {};
          for (const g of garmentsData) {
            map[g.id] = g;
          }

          setGarmentsMap(map);
          setOutfits(outfitsData);
        } catch {
          if (isActive) setOutfits([]);
        } finally {
          if (isActive) setLoading(false);
        }
      }

      load();
      return () => {
        isActive = false;
      };
    }, [user])
  );

  function getOutfitTitle(outfit: Outfit) {
    const occ = getOutfitOccasionLabel(outfit);
    const st = STYLES.find((s) => s.id === outfit.style)?.label || outfit.style;
    return `${occ} · ${st}`;
  }

  function getOutfitDate(timestamp: number) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  function getOutfitGarments(outfit: Outfit): Garment[] {
    return outfit.garmentIds
      .map((id) => garmentsMap[id])
      .filter((g): g is Garment => Boolean(g))
      .sort((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category])
      .slice(0, 4);
  }

  /** Exclui um look salvo; as peças continuam no guarda-roupa (RF26 / UC26). */
  function handleDeleteOutfit(item: Outfit) {
    if (!user) return;
    const title = getOutfitTitle(item);
    const execute = async () => {
      try {
        await deleteSavedOutfit(user.uid, item.id);
        setOutfits((prev) => prev.filter((o) => o.id !== item.id));
        if (Platform.OS === 'web') window.alert('Look excluído.');
        else Alert.alert('Look excluído', 'As peças continuam no seu guarda-roupa.');
      } catch {
        if (Platform.OS === 'web') window.alert('Não foi possível excluir o look.');
        else Alert.alert('Erro', 'Não foi possível excluir o look.');
      }
    };
    const message = `Excluir o look "${title}"? As peças continuam no seu guarda-roupa.`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) execute();
      return;
    }
    Alert.alert('Excluir look', message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: execute },
    ]);
  }

  function handleOpenOutfit(item: Outfit) {
    router.push({
      pathname: '/outfit/suggestion' as any,
      params: {
        occasion: item.occasion,
        occasionName: item.occasionName ?? '',
        customOccasionId: item.customOccasionId ?? '',
        style: item.style,
        garmentIds: item.garmentIds.join(','),
        alreadySaved: '1',
      },
    });
  }

  return (
    <SafeAreaView style={styles.outerContainer} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={() => router.back()} style={styles.backButton}>
            <Feather name="chevron-left" size={24} color={colors.text.primary} />
          </Pressable>
          <Text style={styles.title} {...({ translate: 'no' } as any)}>
            Looks salvos
          </Text>
          <View style={{ width: 42 }} />
        </View>

        {loading ? (
          <SkeletonGarmentGrid count={4} />
        ) : outfits.length === 0 ? (
          <View style={styles.centerContainer}>
            <Feather name="heart" size={56} color={colors.text.secondary} style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>Nenhum look salvo ainda</Text>
            <Text style={styles.emptySubtitle}>
              Gere looks em “Pedir look” e salve suas combinações favoritas aqui.
            </Text>
          </View>
        ) : (
          <FlatList
            data={outfits}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const outfitGarments = getOutfitGarments(item);

              return (
                <Animated.View
                  style={styles.cardPressable}
                  entering={FadeInDown.delay(staggerDelay(index))
                    .springify()
                    .damping(motion.spring.gentle.damping)
                    .stiffness(motion.spring.gentle.stiffness)}
                  exiting={ZoomOut.duration(motion.duration.fast)}
                  layout={LinearTransition.springify().damping(motion.spring.gentle.damping)}
                >
                <Pressable onPress={() => handleOpenOutfit(item)}>
                  <TartanCard padding={6}>
                    <View style={styles.cardInner}>
                      <View style={styles.thumbnailsGrid}>
                        {[0, 1, 2, 3].map((idx) => {
                          const garment = outfitGarments[idx];
                          const hasValidPhoto =
                            Boolean(garment?.photoUrl) && !failedImages[garment.id];

                          return (
                            <View key={idx} style={styles.thumbnailBox}>
                              {garment ? (
                                hasValidPhoto ? (
                                  <Photo
                                    source={{ uri: garment.photoUrl }}
                                    style={styles.thumbnailImage}
                                    onError={() =>
                                      setFailedImages((prev) => ({
                                        ...prev,
                                        [garment.id]: true,
                                      }))
                                    }
                                  />
                                ) : (
                                  <MaterialCommunityIcons
                                    name={getCategoryIcon(garment.category)}
                                    size={22}
                                    color={colors.text.secondary}
                                  />
                                )
                              ) : (
                                <View style={styles.emptySlot} />
                              )}
                            </View>
                          );
                        })}
                      </View>

                      <View style={styles.cardInfo}>
                        <Text
                          style={styles.cardTitle}
                          numberOfLines={1}
                          {...({ translate: 'no' } as any)}
                        >
                          {getOutfitTitle(item)}
                        </Text>
                        <View style={styles.cardFooter}>
                          <Text style={styles.cardDate}>{getOutfitDate(item.createdAt)}</Text>
                          <Pressable
                            hitSlop={10}
                            onPress={() => handleDeleteOutfit(item)}
                            accessibilityLabel={`Excluir look ${getOutfitTitle(item)}`}
                          >
                            <Feather name="trash-2" size={16} color={colors.semantic.error.text} />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </TartanCard>
                </Pressable>
                </Animated.View>
              );
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 500,
    backgroundColor: colors.background,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screenPadding,
    marginBottom: spacing.xl,
  },
  backButton: {
    width: touchTargets.chip,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    ...retroShadow.soft,
  },
  title: {
    ...typography.scale.title2,
    color: colors.text.primary,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  emptyIcon: {
    marginBottom: spacing.md,
    opacity: 0.6,
  },
  emptyTitle: {
    ...typography.scale.title3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.scale.small,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.xxl,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  cardPressable: {
    width: '48%',
  },
  cardInner: {
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  thumbnailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.md,
    padding: spacing.xs,
    marginBottom: spacing.sm,
  },
  thumbnailBox: {
    width: '47%',
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  emptySlot: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surfaceAlt,
  },
  cardInfo: {
    paddingTop: spacing.xs,
  },
  cardTitle: {
    ...typography.scale.button,
    color: colors.text.primary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardDate: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
});