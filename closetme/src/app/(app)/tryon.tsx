import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { CATEGORIES } from "@/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { BeforeAfter } from "@/features/tryon/components/BeforeAfter";
import { GeneratingProgress } from "@/features/tryon/components/GeneratingProgress";
import { OverlayCanvas } from "@/features/tryon/components/OverlayCanvas";
import { haptics } from "@/lib/haptics";
import {
  AI_TRY_ON_CATEGORIES,
  getTryOnConsent,
  preparePersonPhoto,
  runAiTryOn,
  setTryOnConsent,
} from "@/features/tryon/services/tryOnService";
import type { ImagePayload } from "@/features/wardrobe/services/garmentAiService";
import { listGarments } from "@/features/wardrobe/services/garmentService";
import {
  pickImageFromGallery,
  takePhotoWithCamera,
} from "@/features/wardrobe/services/imageService";
import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import type { Garment } from "@/types";
import { measureAsync, TRY_ON_TARGET_MS } from "@/lib/performance";
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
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

type Mode = "ai" | "overlay";

/** Provador virtual (RF20–RF24 / UC21–UC25), com consentimento (RNF14). */
export default function TryOnScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ garmentIds?: string }>();
  const preselected = params.garmentIds ? params.garmentIds.split(",") : [];

  const [consent, setConsent] = useState<Date | null | undefined>(undefined);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [person, setPerson] = useState<{
    uri: string;
    payload: ImagePayload;
  } | null>(null);
  const [mode, setMode] = useState<Mode>("ai");
  const [aiGarmentId, setAiGarmentId] = useState<string | null>(null);
  const [overlayIds, setOverlayIds] = useState<string[]>(preselected);
  const [resultUri, setResultUri] = useState<string | null>(null);
  const [resultSeconds, setResultSeconds] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingConsent, setSavingConsent] = useState(false);

  useEffect(() => {
    if (!user) return;
    getTryOnConsent(user.uid)
      .then(setConsent)
      .catch(() => setConsent(null));
    listGarments(user.uid)
      .then((list) => {
        const withPhoto = list.filter((g) => g.photoUrl);
        setGarments(withPhoto);
        // Pré-seleciona a peça de cima do look que abriu o provador.
        const top = withPhoto.find(
          (g) =>
            preselected.includes(g.id) &&
            (AI_TRY_ON_CATEGORIES as readonly string[]).includes(g.category),
        );
        if (top) setAiGarmentId(top.id);
      })
      .catch((err) => console.warn("[ClosetMe] Erro ao carregar peças:", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleConsent() {
    if (!user) return;
    try {
      setSavingConsent(true);
      await setTryOnConsent(user.uid, true);
      setConsent(new Date());
    } catch {
      setError("Não foi possível registrar a autorização. Tente de novo.");
    } finally {
      setSavingConsent(false);
    }
  }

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
      setPerson(await preparePersonPhoto(raw));
      setResultUri(null);
      setError(null);
    } catch {
      setError("Não foi possível usar essa foto. Tente outra.");
    }
  }

  async function handleGenerate() {
    if (!person || !aiGarmentId) return;
    try {
      setGenerating(true);
      setError(null);
      const { result, ms } = await measureAsync(
        "Provador com IA",
        () => runAiTryOn(person.payload, aiGarmentId),
        TRY_ON_TARGET_MS,
      );
      setResultUri(result);
      setResultSeconds(Math.round(ms / 1000));
      haptics.success();
    } catch (err: any) {
      setError(err?.message ?? "Não foi possível gerar o provador.");
      haptics.warning();
    } finally {
      setGenerating(false);
    }
  }

  // ---------------------------------------------------------------------
  // 1. Consentimento na primeira utilização (UC23 / RNF14)
  // ---------------------------------------------------------------------
  if (consent === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.text.primary} />
      </View>
    );
  }

  if (consent === null) {
    return (
      <SafeAreaView style={styles.outer} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader title="Provador virtual" helpTopic="try-on" />
          <View style={styles.card}>
            <Feather name="shield" size={28} color={colors.text.primary} />
            <Text style={styles.cardTitle}>Autorização de uso da imagem</Text>
            <Text style={styles.body}>
              Para ver as peças em você, o provador usa uma foto sua. Antes,
              precisamos da sua autorização:
            </Text>
            {[
              "Modo sem IA: a foto fica só no seu celular.",
              "Modo com IA: a foto é enviada ao serviço que gera a imagem (modelo IDM-VTON, no Hugging Face) apenas para criar o resultado.",
              "O ClosetMe não guarda sua foto nem o resultado, e não usa sua imagem para nenhuma outra finalidade.",
              "Você pode retirar a autorização quando quiser, em Perfil > Preferências.",
            ].map((item) => (
              <Text key={item} style={styles.bullet}>
                • {item}
              </Text>
            ))}
            <Button
              title="Autorizo o uso da minha imagem"
              onPress={handleConsent}
              loading={savingConsent}
              style={{ marginTop: spacing.lg }}
            />
            <Pressable onPress={() => router.back()} style={styles.link}>
              <Text style={styles.linkText}>Agora não</Text>
            </Pressable>
            <Text style={styles.caption}>
              Sem a autorização, o provador virtual não pode ser usado.
            </Text>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------------------
  // 2. Provador
  // ---------------------------------------------------------------------
  const aiGarments = garments.filter((g) =>
    (AI_TRY_ON_CATEGORIES as readonly string[]).includes(g.category),
  );
  const overlayGarments = garments.filter((g) => overlayIds.includes(g.id));
  const categoryLabel = (g: Garment) =>
    CATEGORIES.find((c) => c.id === g.category)?.label ?? g.category;

  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Provador virtual" helpTopic="try-on" />

        {/* Foto própria (UC23) */}
        {!person ? (
          <View style={styles.photoBox}>
            <Feather name="user" size={36} color={colors.text.primary} />
            <Text style={styles.cardTitle}>Escolha uma foto sua</Text>
            <Text style={styles.caption}>
              De frente, corpo inteiro ou da cintura para cima, com boa luz.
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
          >
            <Feather name="refresh-cw" size={14} color={colors.text.primary} />
            <Text style={styles.linkText}>Trocar foto</Text>
          </Pressable>
        )}

        <View style={styles.row}>
          <Chip
            label="Com IA"
            selected={mode === "ai"}
            onPress={() => setMode("ai")}
          />
          <Chip
            label="Sem IA"
            selected={mode === "overlay"}
            onPress={() => setMode("overlay")}
          />
        </View>

        {mode === "ai" ? (
          <>
            <Text style={styles.caption}>
              Gera uma imagem realista de você com a peça. Funciona com peças de
              cima e leva cerca de 30 segundos. Até 5 por dia.
            </Text>
            <Text style={styles.label}>Escolha a peça</Text>
            {aiGarments.length === 0 ? (
              <Text style={styles.caption}>
                Cadastre uma peça de cima com foto para usar o modo com IA.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.row}>
                  {aiGarments.map((g) => (
                    <Pressable
                      key={g.id}
                      onPress={() => {
                        setAiGarmentId(g.id);
                        setResultUri(null);
                      }}
                      style={[
                        styles.thumb,
                        aiGarmentId === g.id && styles.thumbSelected,
                      ]}
                      accessibilityLabel={g.name}
                    >
                      <Photo
                        source={{ uri: g.photoUrl }}
                        style={styles.thumbImage}
                      />
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )}

            {resultUri && person ? (
              <>
                <BeforeAfter beforeUri={person.uri} afterUri={resultUri} />
                {resultSeconds !== null ? (
                  <Text style={[styles.caption, styles.timing]}>
                    Gerado em {resultSeconds} s
                  </Text>
                ) : null}
              </>
            ) : person ? (
              <Photo source={{ uri: person.uri }} style={styles.result} />
            ) : null}

            {generating ? (
              <GeneratingProgress />
            ) : (
              <Button
                title={resultUri ? "Provar de novo" : "Provar com IA"}
                icon="creation"
                onPress={handleGenerate}
                disabled={!person || !aiGarmentId}
                style={{ marginTop: spacing.lg }}
              />
            )}
          </>
        ) : (
          <>
            <Text style={styles.caption}>
              Monte o look sobre a sua foto com qualquer peça. Grátis e sem
              limite; a foto não sai do celular.
            </Text>
            <Text style={styles.label}>Peças no look</Text>
            <View style={styles.wrap}>
              {garments.map((g) => (
                <Chip
                  key={g.id}
                  label={`${g.name} · ${categoryLabel(g)}`}
                  selected={overlayIds.includes(g.id)}
                  onPress={() =>
                    setOverlayIds((prev) =>
                      prev.includes(g.id)
                        ? prev.filter((id) => id !== g.id)
                        : [...prev, g.id],
                    )
                  }
                />
              ))}
            </View>
            {person ? (
              <OverlayCanvas
                personUri={person.uri}
                garments={overlayGarments}
              />
            ) : null}
          </>
        )}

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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...retroShadow.soft,
  },
  cardTitle: { ...typography.scale.title3, color: colors.text.primary },
  body: { ...typography.scale.small, color: colors.text.primary },
  bullet: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginLeft: spacing.xs,
  },
  caption: {
    ...typography.scale.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.scale.button,
    color: colors.text.primary,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  link: { alignSelf: "center", padding: spacing.md },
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
    marginBottom: spacing.md,
  },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden",
  },
  thumbSelected: {
    borderWidth: 3,
    borderColor: colors.accent.default,
  },
  thumbImage: { width: "100%", height: "100%" },
  result: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    marginTop: spacing.md,
    backgroundColor: colors.surfaceAlt,
  },
  timing: { textAlign: "center", marginTop: spacing.sm },
});
