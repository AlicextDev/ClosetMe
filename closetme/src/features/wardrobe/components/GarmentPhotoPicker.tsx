import { Photo } from "@/components/ui/Photo";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

/** Área da foto no cadastro/edição de peça: escolher, processar, girar e remover. */
export function GarmentPhotoPicker({
  photoUri,
  processing,
  processingLabel,
  rotating,
  onTakePhoto,
  onPickImage,
  onRotate,
  onRemove,
}: {
  photoUri: string | null;
  processing: boolean;
  processingLabel: string;
  /** Giro em andamento: trava os botões da foto. */
  rotating: boolean;
  onTakePhoto: () => void;
  onPickImage: () => void;
  /** Gira 90° no sentido horário. */
  onRotate: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.photoBox}>
      {processing ? (
        <View style={styles.placeholder} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={colors.text.primary} />
          <Text style={styles.processingText}>{processingLabel}</Text>
        </View>
      ) : photoUri ? (
        <View style={styles.previewContainer}>
          <Photo
            source={{ uri: photoUri }}
            style={styles.preview}
            contentFit="contain"
          />
          <Pressable
            onPress={onRotate}
            disabled={rotating}
            style={styles.rotateButton}
            accessibilityRole="button"
            accessibilityLabel="Girar foto"
            hitSlop={8}
          >
            {rotating ? (
              <ActivityIndicator size="small" color={colors.text.primary} />
            ) : (
              <Feather name="rotate-cw" size={18} color={colors.text.primary} />
            )}
            <Text style={styles.actionText}>Girar</Text>
          </Pressable>
          <Pressable
            onPress={onRemove}
            disabled={rotating}
            style={styles.removeButton}
            accessibilityRole="button"
            accessibilityLabel="Remover foto"
            hitSlop={8}
          >
            <Feather
              name="trash-2"
              size={18}
              color={colors.semantic.error.text}
            />
          </Pressable>
        </View>
      ) : (
        <View style={styles.placeholder}>
          <MaterialCommunityIcons
            name="camera-outline"
            size={36}
            color={colors.text.primary}
          />
          <Text style={styles.instructions}>Adicione uma foto da peça</Text>
          <View style={styles.buttonsRow}>
            <Pressable
              onPress={onTakePhoto}
              style={styles.actionButton}
              accessibilityRole="button"
            >
              <Feather name="camera" size={16} color={colors.text.primary} />
              <Text style={styles.actionText}>Câmera</Text>
            </Pressable>
            <Pressable
              onPress={onPickImage}
              style={styles.actionButton}
              accessibilityRole="button"
            >
              <Feather name="image" size={16} color={colors.text.primary} />
              <Text style={styles.actionText}>Galeria</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => router.push("/photo-guide")}
            style={styles.guideLink}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Feather name="sun" size={16} color={colors.text.primary} />
            <Text style={styles.guideText}>Como tirar uma boa foto</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photoBox: {
    width: "100%",
    minHeight: 180,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    borderStyle: "dashed",
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
    overflow: "hidden",
  },
  placeholder: {
    alignItems: "center",
    padding: spacing.lg,
  },
  processingText: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginTop: spacing.md,
    textAlign: "center",
  },
  instructions: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  buttonsRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.primary.default,
    paddingHorizontal: spacing.lg,
    height: touchTargets.chip,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    ...retroShadow.soft,
  },
  actionText: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  guideLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  guideText: {
    ...typography.scale.small,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  previewContainer: {
    width: "100%",
    height: 220,
    position: "relative",
    backgroundColor: colors.surfaceAlt,
  },
  preview: {
    width: "100%",
    height: "100%",
  },
  rotateButton: {
    position: "absolute",
    bottom: spacing.md,
    right: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
  },
  removeButton: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    padding: spacing.sm,
    borderRadius: radii.full,
  },
});
