import { Chip } from "@/components/ui/Chip";
import { Photo } from "@/components/ui/Photo";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { CATEGORIES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { OverlayCanvas } from "@/features/tryon/components/OverlayCanvas";
import { preparePersonPhoto } from "@/features/tryon/services/tryOnService";
import { listGarments } from "@/features/wardrobe/services/garmentService";
import {
  pickImageFromGallery,
  takePhotoWithCamera,
} from "@/features/wardrobe/services/imageService";
import { CATEGORY_ORDER } from "@/features/wardrobe/utils/garmentDisplay";
import { haptics } from "@/lib/haptics";
import { colors, radii, spacing, typography } from "@/theme";
import type { Garment } from "@/types";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Provador virtual (RF20–RF24 / UC21–UC25): a pessoa coloca as fotos das
 * peças sobre uma foto dela e ajusta posição, tamanho e giro. Tudo acontece
 * no celular: a foto pessoal não é enviada nem guardada.
 */
export default function TryOnScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ garmentIds?: string }>();
  // "Provar este look" abre com todas as peças do look já colocadas.
  const preselected = params.garmentIds ? params.garmentIds.split(",") : [];

  const [garments, setGarments] = useState<Garment[] | null>(null);
  const [personUri, setPersonUri] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(preselected);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    listGarments(user.uid)
      .then((list) =>
        setGarments(
          list
            .filter((g) => g.photoUrl)
            .sort(
              (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category],
            ),
        ),
      )
      .catch((err) => {
        console.warn("[ClosetMe] Erro ao carregar peças:", err);
        setGarments([]);
      });
  }, [user]);

  async function handlePhoto(source: "camera" | "gallery") {
    const options = {
      crop: true,
      aspect: [3, 4] as [number, number],
      subject: "uma foto sua",
    };
    const raw =
      source === "camera"
        ? await takePhotoWithCamera(options)
        : await pickImageFromGallery(options);
    if (!raw) return;
    try {
      setPersonUri(await preparePersonPhoto(raw));
      setError(null);
    } catch {
      setError("Não foi possível usar essa foto. Tente outra.");
    }
  }

  function toggleGarment(id: string) {
    haptics.select();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  }

  const selectedGarments = (garments ?? []).filter((g) =>
    selectedIds.includes(g.id),
  );
  const categoryLabel = (g: Garment) =>
    CATEGORIES.find((c) => c.id === g.category)?.label ?? g.category;

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Provador virtual" helpTopic="try-on" />

        {!personUri ? (
          <View style={styles.photoBox}>
            <Feather name="user" size={36} color={colors.text.primary} />
            <Text style={styles.cardTitle}>Escolha uma foto sua</Text>
            <Text style={[styles.caption, styles.centered]}>
              De frente, corpo inteiro, com boa luz. A foto fica só no seu
              celular.
            </Text>
            <View style={styles.row}>
              <Chip label="Câmera" onPress={() => handlePhoto("camera")} />
              <Chip label="Galeria" onPress={() => handlePhoto("gallery")} />
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => handlePhoto("gallery")}
            style={styles.changePhoto}
            accessibilityRole="button"
          >
            <Feather name="refresh-cw" size={14} color={colors.text.primary} />
            <Text style={styles.linkText}>Trocar foto</Text>
          </Pressable>
        )}

        <Text style={styles.label}>Peças no look</Text>
        <Text style={styles.caption}>
          Toque nas peças para colocar ou tirar. Na foto, arraste para mover,
          faça pinça para mudar o tamanho e gire com dois dedos.
        </Text>

        {garments === null ? (
          <ActivityIndicator color={colors.text.primary} />
        ) : garments.length === 0 ? (
          <Text style={styles.caption}>
            Cadastre peças com foto no guarda-roupa para montar o look.
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbList}
          >
            {garments.map((g) => {
              const selected = selectedIds.includes(g.id);
              return (
                <Pressable
                  key={g.id}
                  onPress={() => toggleGarment(g.id)}
                  style={styles.thumbItem}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${g.name}, ${categoryLabel(g)}`}
                >
                  <View
                    style={[styles.thumb, selected && styles.thumbSelected]}
                  >
                    <Photo
                      source={{ uri: g.photoUrl }}
                      style={styles.thumbImage}
                      contentFit="contain"
                    />
                    {selected ? (
                      <View style={styles.check}>
                        <Feather
                          name="check"
                          size={12}
                          color={colors.text.primary}
                        />
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.thumbLabel} numberOfLines={1}>
                    {categoryLabel(g)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {personUri ? (
          <OverlayCanvas personUri={personUri} garments={selectedGarments} />
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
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
  cardTitle: { ...typography.scale.title3, color: colors.text.primary },
  caption: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  centered: { textAlign: "center" },
  label: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  linkText: {
    ...typography.scale.small,
    color: colors.text.primary,
    textDecorationLine: "underline",
  },
  error: {
    ...typography.scale.small,
    color: colors.semantic.error.text,
    marginTop: spacing.md,
    textAlign: "center",
  },
  photoBox: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radii.card,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    marginBottom: spacing.lg,
  },
  changePhoto: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    alignSelf: "flex-end",
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  thumbList: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  thumbItem: { width: 80, alignItems: "center" },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  thumbSelected: {
    borderWidth: 3,
    borderColor: colors.accent.default,
  },
  thumbImage: { width: "100%", height: "100%", backgroundColor: "transparent" },
  check: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.primary.default,
    justifyContent: "center",
    alignItems: "center",
  },
  thumbLabel: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
});
