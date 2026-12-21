import { showAlert } from "@/lib/alert";
import { haptics } from "@/lib/haptics";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  CATEGORIES,
  COLORS,
  SEASONS,
  SIZE_SUGGESTIONS,
  STYLES,
} from "@/constants";
import { GarmentPhotoPicker } from "@/features/wardrobe/components/GarmentPhotoPicker";
import {
  toggleColor,
  toggleSeason,
} from "@/features/wardrobe/utils/garmentSelection";
import { identifyGarmentFromImage } from "@/features/wardrobe/services/garmentAiService";
import {
  loadSavedPhoto,
  pickImageFromGallery,
  processGarmentImage,
  rotateProcessedImage,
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
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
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
  const [garmentColors, setGarmentColors] = useState<GarmentColor[]>(
    initialValues?.colors ?? [],
  );
  const [selectedStyles, setSelectedStyles] = useState<GarmentStyle[]>(
    initialValues?.styles ?? [],
  );
  const [seasons, setSeasons] = useState<GarmentSeason[]>(
    initialValues?.seasons ?? [],
  );
  const [size, setSize] = useState(initialValues?.size ?? "");
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rotating, setRotating] = useState(false);

  async function handleRawImage(rawUri: string) {
    try {
      setProcessingPhoto(true);
      let processed = await processGarmentImage(rawUri);

      // A IA também diz quanto girar a foto para a peça ficar em pé. Na
      // edição ela roda só para isso: os campos já preenchidos não mudam.
      const detected = await identifyGarmentFromImage(processed.payload);
      if (detected?.rotation) {
        processed = await rotateProcessedImage(processed, detected.rotation);
      }
      setProcessedImage(processed);
      setPhotoUri(processed.uri);
      setPhotoChanged(true);

      if (detected && autoFillFromPhoto) {
        if (!name.trim()) setName(detected.name);
        setCategory(detected.category);
        if (detected.colors.length > 0) setGarmentColors(detected.colors);
        if (detected.styles?.length > 0) setSelectedStyles(detected.styles);
        if (detected.seasons.length > 0) setSeasons(detected.seasons);
      }
    } catch (err) {
      console.warn("[ClosetMe] Falha ao processar a foto:", err);
      showAlert(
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

  /** Correção manual: a IA pode errar o lado em algumas peças. */
  async function handleRotatePhoto() {
    if (!photoUri || rotating) return;
    setRotating(true);
    haptics.select();
    try {
      // Na edição, a foto salva só é baixada se a pessoa quiser girar.
      const current = processedImage ?? (await loadSavedPhoto(photoUri));
      const rotated = await rotateProcessedImage(current, 90);
      setProcessedImage(rotated);
      setPhotoUri(rotated.uri);
      setPhotoChanged(true);
    } catch (err) {
      console.warn("[ClosetMe] Falha ao girar a foto:", err);
      showAlert("Foto não girada", "Não foi possível girar a foto. Tente de novo.");
    } finally {
      setRotating(false);
    }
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
      showAlert("Nome obrigatório", "Dê um nome para a sua peça.");
      return;
    }
    if (!category) {
      showAlert("Categoria obrigatória", "Selecione a categoria da peça.");
      return;
    }
    if (garmentColors.length === 0) {
      showAlert("Cor obrigatória", "Selecione pelo menos uma cor.");
      return;
    }
    if (selectedStyles.length === 0) {
      showAlert("Estilo obrigatório", "Selecione pelo menos um estilo.");
      return;
    }
    if (seasons.length === 0) {
      showAlert("Estação obrigatória", "Selecione pelo menos uma estação.");
      return;
    }

    try {
      setLoading(true);
      await onSubmit(
        {
          name: name.trim(),
          category,
          colors: garmentColors,
          styles: selectedStyles,
          seasons,
          size: size.trim() || undefined,
        },
        photoChanged ? processedImage : undefined,
      );
    } catch (err: any) {
      console.warn("[ClosetMe] Erro ao salvar peça:", err);
      showAlert(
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
              accessibilityRole="button"
              accessibilityLabel="Fechar sem salvar"
            >
              <Feather name="x" size={22} color={colors.text.primary} />
            </Pressable>
            <Text style={styles.headerTitle}>{title}</Text>
            <View style={{ width: 42 }} />
          </View>

          <GarmentPhotoPicker
            photoUri={photoUri}
            processing={processingPhoto}
            processingLabel={
              autoFillFromPhoto
                ? "Tirando o fundo, ajustando a luz e identificando a peça..."
                : "Tirando o fundo e ajustando a luz..."
            }
            onTakePhoto={handleTakePhoto}
            onPickImage={handlePickImage}
            rotating={rotating}
            onRotate={handleRotatePhoto}
            onRemove={handleRemovePhoto}
          />

          <Input
            label="Nome da peça"
            placeholder="Ex.: Camiseta básica"
            value={name}
            onChangeText={setName}
            maxLength={80}
          />

          <Text style={styles.sectionLabel}>Categoria</Text>
          <View style={styles.chipsRow}>
            {CATEGORIES.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={category === item.id}
                onPress={() => setCategory(item.id)}
              />
            ))}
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
            {SIZE_SUGGESTIONS.map((s) => (
              <Chip
                key={s}
                label={s}
                selected={size.trim() === s}
                onPress={() => setSize(size.trim() === s ? "" : s)}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Cores</Text>
          <Text style={styles.sectionHelp}>
            Até 3. A primeira que você marcar é a principal.
          </Text>
          <View style={styles.chipsRow}>
            {COLORS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={garmentColors.includes(item.id)}
                onPress={() =>
                  setGarmentColors((prev) => toggleColor(prev, item.id))
                }
                dotColor={item.hex}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Estilo</Text>
          <Text style={styles.sectionHelp}>Pode escolher mais de um.</Text>
          <View style={styles.chipsRow}>
            {STYLES.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={selectedStyles.includes(item.id)}
                onPress={() => toggleStyle(item.id)}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Estações</Text>
          <Text style={styles.sectionHelp}>
            Pode escolher mais de uma. “Todo ano” vale para todas.
          </Text>
          <View style={styles.chipsRow}>
            {SEASONS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={seasons.includes(item.id)}
                onPress={() =>
                  setSeasons((prev) => toggleSeason(prev, item.id))
                }
              />
            ))}
          </View>

          <Button
            title={submitLabel}
            onPress={handleSave}
            loading={loading}
            disabled={processingPhoto || rotating}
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
