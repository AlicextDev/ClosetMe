import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
  ZoomOut,
} from "react-native-reanimated";
import { Photo } from "../../../components/ui/Photo";
import { Pressable3D } from "../../../components/ui/Pressable3D";
import { TartanCard } from "../../../components/ui/TartanCard";
import {
  colors,
  motion,
  radii,
  spacing,
  staggerDelay,
  typography,
} from "../../../theme";
import type { GarmentCategory } from "../../../types";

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

interface GarmentCardProps {
  name: string;
  subtitle: string;
  category: GarmentCategory;
  photoUrl?: string;
  /** Posição na grade: define o atraso da entrada em cascata. */
  index: number;
  /** Depois da primeira carga, os cartões novos entram sem atraso. */
  cascade: boolean;
  onPress: () => void;
  onPhotoError: () => void;
}

/**
 * Cartão de peça da grade do guarda-roupa. Entra subindo em cascata, sai
 * encolhendo (ao filtrar ou excluir) e desliza para a nova posição quando
 * a grade muda.
 */
export function GarmentCard({
  name,
  subtitle,
  category,
  photoUrl,
  index,
  cascade,
  onPress,
  onPhotoError,
}: GarmentCardProps) {
  const entering = FadeInDown.delay(cascade ? staggerDelay(index) : 0)
    .springify()
    .damping(motion.spring.gentle.damping)
    .stiffness(motion.spring.gentle.stiffness)
    .mass(motion.spring.gentle.mass);

  return (
    <Animated.View
      style={styles.wrapper}
      entering={entering}
      exiting={ZoomOut.duration(motion.duration.fast)}
      layout={LinearTransition.springify()
        .damping(motion.spring.gentle.damping)
        .stiffness(motion.spring.gentle.stiffness)}
    >
      <Pressable3D
        flat
        borderRadius={radii.card}
        onPress={onPress}
        accessibilityLabel={`${name}, ${subtitle}`}
      >
        <TartanCard>
          <View style={styles.imageContainer}>
            {photoUrl ? (
              <Photo
                source={{ uri: photoUrl }}
                style={styles.image}
                onError={onPhotoError}
              />
            ) : (
              <MaterialCommunityIcons
                name={getCategoryIcon(category)}
                size={44}
                color={colors.text.secondary}
              />
            )}
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </TartanCard>
      </Pressable3D>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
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
