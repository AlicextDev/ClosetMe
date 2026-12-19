import { Image, type ImageProps } from "expo-image";
import { photoCacheKey } from "../../lib/photoCache";
import { colors, motion } from "../../theme";

/**
 * Foto do app (peças, looks, provador) com expo-image: aparece com fade em
 * vez de surgir de repente e fica em cache na memória e no disco. Fotos do
 * Storage usam uma chave de cache estável, que não muda com o token da URL.
 */
export function Photo({
  contentFit = "cover",
  transition = motion.duration.base,
  style,
  source,
  ...props
}: ImageProps) {
  const uri =
    source && typeof source === "object" && !Array.isArray(source)
      ? (source as { uri?: string }).uri
      : undefined;
  const cacheKey = photoCacheKey(uri);

  return (
    <Image
      source={cacheKey ? { uri, cacheKey } : source}
      contentFit={contentFit}
      transition={transition}
      cachePolicy="memory-disk"
      style={[{ backgroundColor: colors.surfaceAlt }, style]}
      {...props}
    />
  );
}
