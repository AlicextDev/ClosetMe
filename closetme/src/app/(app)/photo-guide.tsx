import { Button } from "@/components/ui/Button";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { PhotoGuide } from "@/features/help/components/PhotoGuide";
import { colors, spacing, typography } from "@/theme";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Como fotografar as roupas: aberto pelo cadastro da peça e pela Ajuda. */
export default function PhotoGuideScreen() {
  return (
    <SafeAreaView style={styles.outer} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Fotos sem sombra" />
        <Text style={styles.intro}>
          O app tira o fundo da foto, mas não apaga as sombras que caem em cima da
          roupa. Com estes 4 cuidados, dá para evitar quase todas.
        </Text>
        <PhotoGuide />
        <Button
          title="Entendi"
          onPress={() => router.back()}
          style={styles.button}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
  },
  intro: {
    ...typography.scale.small,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  button: { marginTop: spacing.xl },
});
