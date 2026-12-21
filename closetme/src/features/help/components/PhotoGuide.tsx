import { colors, radii, retroShadow, spacing, typography } from "@/theme";
import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { PhotoGuideArt, type PhotoGuideScene } from "./PhotoGuideArt";

interface GuideStep {
  title: string;
  text: string;
  good: { scene: PhotoGuideScene; label: string };
  bad: { scene: PhotoGuideScene; label: string };
}

const STEPS: GuideStep[] = [
  {
    title: "Use a luz da janela",
    text: "De dia, coloque a peça perto da janela, com a luz vindo de lado. Desligue o flash.",
    good: { scene: "light-good", label: "Luz do dia, de lado" },
    bad: { scene: "light-bad", label: "Escuro, com flash" },
  },
  {
    title: "Não faça sombra na peça",
    text: "Antes de tocar no botão, olhe a tela: se aparecer a sombra do celular ou da sua mão, dê um passo para o lado.",
    good: { scene: "shadow-good", label: "Peça toda clara" },
    bad: { scene: "shadow-bad", label: "Sombra do celular" },
  },
  {
    title: "Estique num fundo liso",
    text: "Alise a peça sobre a cama, o chão ou pendurada na parede. O fundo deve ser liso e de cor diferente da roupa.",
    good: { scene: "surface-good", label: "Esticada, fundo liso" },
    bad: { scene: "surface-bad", label: "Amassada, estampado" },
  },
  {
    title: "Mostre a peça inteira",
    text: "Deixe o celular reto, bem em frente à peça, com um espacinho sobrando em volta.",
    good: { scene: "frame-good", label: "Inteira na foto" },
    bad: { scene: "frame-bad", label: "Pedaço cortado" },
  },
];

/** Mini tutorial ilustrado: como fotografar as roupas sem sombra. */
export function PhotoGuide() {
  return (
    <View style={styles.list}>
      {STEPS.map((step, i) => (
        <View key={step.title} style={styles.card}>
          <Text style={styles.title} accessibilityRole="header">
            {i + 1}. {step.title}
          </Text>
          <Text style={styles.text}>{step.text}</Text>
          <View style={styles.examples}>
            <Example {...step.good} good />
            <Example {...step.bad} good={false} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Example({
  scene,
  label,
  good,
}: {
  scene: PhotoGuideScene;
  label: string;
  good: boolean;
}) {
  const tone = good ? colors.semantic.success : colors.semantic.error;
  return (
    <View
      style={styles.example}
      accessible
      accessibilityLabel={`${good ? "Certo" : "Errado"}: ${label}`}
    >
      <View style={[styles.art, { borderColor: tone.text }]}>
        <PhotoGuideArt scene={scene} />
      </View>
      <View style={styles.labelRow}>
        <Feather
          name={good ? "check-circle" : "x-circle"}
          size={16}
          color={tone.text}
        />
        <Text style={[styles.label, { color: tone.text }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  card: {
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.borderRetro,
    backgroundColor: colors.surface,
    ...retroShadow.soft,
  },
  title: { ...typography.scale.title3, color: colors.text.primary },
  text: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  examples: { flexDirection: "row", gap: spacing.md },
  example: { flex: 1 },
  art: {
    aspectRatio: 120 / 104,
    borderRadius: radii.md,
    borderWidth: 2,
    backgroundColor: colors.secondary.subtle,
    overflow: "hidden",
  },
  labelRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  label: {
    flex: 1,
    ...typography.scale.caption,
    fontFamily: typography.fontFamily.button,
  },
});
