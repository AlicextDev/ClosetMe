import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  CATEGORIES,
  COLORS,
  SEASONS,
  SIZE_SUGGESTIONS,
  STYLES,
} from "@/constants";
import { identifyGarmentFromImage } from "@/features/wardrobe/services/garmentAiService";
import {
  pickImageFromGallery,
  processGarmentImage,
  takePhotoWithCamera,
  type ProcessedImage,
} from "@/features/wardrobe/services/imageService";
import {
  colors,
  radii,
  retroShadow,
  spacing,
  touchTargets,
  typography,
} from "@/theme";
import type {
  GarmentCategory,
  GarmentColor,
  GarmentInput,
  GarmentSeason,
  GarmentStyle,
} from "@/types";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface GarmentFormProps {
  title: string;
  submitLabel: string;
  /** Valores iniciais (edição). Sem eles, o formulário começa vazio. */
  initialValues?: GarmentInput;
  /** Foto atual da peça (edição). */
  initialPhotoUrl?: string;
  /**
   * Preenche os campos com a análise da IA ao escolher uma foto.
   * Na edição fica desligado para não sobrescrever o que o usuário ajustou.
   */
  autoFillFromPhoto?: boolean;
  /**
   * photo: undefined = foto não mudou; null = foto removida;
   * imagem = foto nova.
   */
  onSubmit: (
    data: GarmentInput,
    photo: ProcessedImage | null | undefined,
  ) => Promise<void>;
}

/** Formulário de peça usado no cadastro (RF03–RF05) e na edição (RF09). */
export function GarmentForm({
  title,
  submitLabel,
  initialValues,
  initialPhotoUrl,
  autoFillFromPhoto = true,
  onSubmit,
}: GarmentFormProps) {
  const [photoUri, setPhotoUri] = useState<string | null>(
    initialPhotoUrl || null,
  );
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(
    null,
  );
  const [photoChanged, setPhotoChanged] = useState(false);
  const [name, setName] = useState(initialValues?.name ?? "");
  const [category, setCategory] = useState<GarmentCategory | null>(
    initialValues?.category ?? null,
  );
  const [color, setColor] = useState<GarmentColor | null>(
    initialValues?.color ?? null,
  );
  const [selectedStyles, setSelectedStyles] = useState<GarmentStyle[]>(
    initialValues?.styles ?? [],
  );
  const [season, setSeason] = useState<GarmentSeason | null>(
    initialValues?.season ?? null,
  );
  const [size, setSize] = useState(initialValues?.size ?? "");
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRawImage(rawUri: string) {
    try {
      setProcessingPhoto(true);
      const processed = await processGarmentImage(rawUri);
      setProcessedImage(processed);
      setPhotoUri(processed.uri);
      setPhotoChanged(true);

      if (!autoFillFromPhoto) return;
      const detected = await identifyGarmentFromImage(processed.payload);
      if (detected) {
        if (!name.trim()) setName(detected.name);
        setCategory(detected.category);
        setColor(detected.color);
        if (detected.styles?.length > 0) setSelectedStyles(detected.styles);
        setSeason(detected.season);
      }
    } catch (err) {
      console.warn("[ClosetMe] Falha ao processar a foto:", err);
      Alert.alert(
        "Foto não processada",
        "Não foi possível usar esta imagem. Tente outra foto.",
      );
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handlePickImage() {
    const uri = await pickImageFromGallery();
    if (uri) await handleRawImage(uri);
  }

  async function handleTakePhoto() {
    const uri = await takePhotoWithCamera();
    if (uri) await handleRawImage(uri);
  }

  function handleRemovePhoto() {
    setPhotoUri(null);
    setProcessedImage(null);
    setPhotoChanged(true);
  }

  function toggleStyle(s: GarmentStyle) {
    setSelectedStyles((prev) =>
      prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s],
    );
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert("Nome obrigatório", "Dê um nome para a sua peça.");
      return;
    }
    if (!category) {
      Alert.alert("Categoria obrigatória", "Selecione a categoria da peça.");
      return;
    }
    if (!color) {
      Alert.alert("Cor obrigatória", "Selecione a cor da peça.");
      return;
    }
    if (selectedStyles.length === 0) {
      Alert.alert("Estilo obrigatório", "Selecione pelo menos um estilo.");
      return;
    }
    if (!season) {
      Alert.alert("Estação obrigatória", "Selecione a estação recomendada.");
      return;
    }

    try {
      setLoading(true);
      await onSubmit(
        {
          name: name.trim(),
          category,
          color,
          styles: selectedStyles,
          season,
          size: size.trim() || undefined,
        },
        photoChanged ? processedImage : undefined,
      );
    } catch (err: any) {
      console.warn("[ClosetMe] Erro ao salvar peça:", err);
      Alert.alert(
        "Erro ao salvar",
        err?.message || "Não foi possível salvar a peça. Tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.outerContainer} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              hitSlop={12}
              onPress={() => router.back()}
              style={styles.closeButton}
            >
              <Feather name="x" size={22} color={colors.text.primary} />
            </Pressable>
            <Text style={styles.headerTitle}>{title}</Text>
            <View style={{ width: 42 }} />
          </View>

          <View style={styles.photoBox}>
            {processingPhoto ? (
              <View style={styles.photoPlaceholder}>
                <ActivityIndicator size="large" color={colors.text.primary} />
                <Text style={styles.processingText}>
                  {autoFillFromPhoto
                    ? "Preparando foto e identificando peça..."
                    : "Preparando foto..."}
                </Text>
              </View>
            ) : photoUri ? (
              <View style={styles.previewContainer}>
                <Photo
                  source={{ uri: photoUri }}
                  style={styles.photoPreview}
                  contentFit="contain"
                />
                <Pressable
                  onPress={handleRemovePhoto}
                  style={styles.removePhotoButton}
                >
                  <Feather
                    name="trash-2"
                    size={18}
                    color={colors.semantic.error.text}
                  />
                </Pressable>
              </View>
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={36}
                  color={colors.text.primary}
                />
                <Text style={styles.photoInstructions}>
                  Adicione uma foto da peça
                </Text>
                <View style={styles.photoButtonsRow}>
                  <Pressable
                    onPress={handleTakePhoto}
                    style={styles.photoActionBtn}
                  >
                    <Feather
                      name="camera"
                      size={16}
                      color={colors.text.primary}
                    />
                    <Text style={styles.photoActionText}>Câmera</Text>
                  </Pressable>
                  <Pressable
                    onPress={handlePickImage}
                    style={styles.photoActionBtn}
                  >
                    <Feather
                      name="image"
                      size={16}
                      color={colors.text.primary}
                    />
                    <Text style={styles.photoActionText}>Galeria</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          <Input
            label="Nome da peça"
            placeholder="Ex.: Camiseta básica"
            value={name}
            onChangeText={setName}
            maxLength={80}
          />

          <Text style={styles.sectionLabel}>Categoria</Text>
          <View style={styles.chipsRow}>
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Input
            label="Tamanho (opcional)"
            placeholder="Ex.: M, 40, Único"
            value={size}
            onChangeText={setSize}
            maxLength={10}
            autoCapitalize="characters"
          />
          <View style={styles.sizeChipsRow}>
            {SIZE_SUGGESTIONS.map((s) => {
              const isSelected = size.trim() === s;
              return (
                <Pressable
                  key={s}
                  onPress={() => setSize(isSelected ? "" : s)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {s}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Cor</Text>
          <View style={styles.chipsRow}>
            {COLORS.map((c) => {
              const isSelected = color === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setColor(c.id)}
                  style={[styles.colorChip, isSelected && styles.chipActive]}
                >
                  <View
                    style={[styles.colorCircle, { backgroundColor: c.hex }]}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Estilo</Text>
          <Text style={styles.sectionHelp}>Pode escolher mais de um.</Text>
          <View style={styles.chipsRow}>
            {STYLES.map((st) => {
              const isSelected = selectedStyles.includes(st.id);
              return (
                <Pressable
                  key={st.id}
                  onPress={() => toggleStyle(st.id)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Estação</Text>
          <View style={styles.chipsRow}>
            {SEASONS.map((se) => {
              const isSelected = season === se.id;
              return (
                <Pressable
                  key={se.id}
                  onPress={() => setSeason(se.id)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {se.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Button
            title={submitLabel}
            onPress={handleSave}
            loading={loading}
            disabled={processingPhoto}
            style={styles.saveButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  },
  scrollContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  closeButton: {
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
  headerTitle: {
    ...typography.scale.title2,
    color: colors.text.primary,
  },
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
  photoPlaceholder: {
    alignItems: "center",
    padding: spacing.lg,
  },
  processingText: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginTop: spacing.md,
    textAlign: "center",
  },
  photoInstructions: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  photoButtonsRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  photoActionBtn: {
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
  photoActionText: {
    ...typography.scale.small,
    fontFamily: typography.fontFamily.button,
    color: colors.text.primary,
  },
  previewContainer: {
    width: "100%",
    height: 220,
    position: "relative",
    backgroundColor: colors.surfaceAlt,
  },
  photoPreview: {
    width: "100%",
    height: "100%",
  },
  removePhotoButton: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    padding: spacing.sm,
    borderRadius: radii.full,
  },
  sectionLabel: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  sectionHelp: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    height: touchTargets.chip,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  colorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: touchTargets.chip,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
  },
  colorCircle: {
    width: 14,
    height: 14,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderRetro,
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
  saveButton: {
    marginTop: spacing.xl,
  },
  sizeChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: -spacing.sm,
    marginBottom: spacing.lg,
  },
});
