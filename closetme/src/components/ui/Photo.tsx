import { Image, type ImageProps } from "expo-image";
import { colors, motion } from "../../theme";

/**
 * Foto do app (peças, looks, provador) com expo-image: aparece com fade em
 * vez de surgir de repente e fica em cache na memória e no disco.
 */
export function Photo({
  contentFit = "cover",
  transition = motion.duration.base,
  style,
  ...props
}: ImageProps) {
  return (
    <Image
      contentFit={contentFit}
      transition={transition}
      cachePolicy="memory-disk"
      style={[{ backgroundColor: colors.surfaceAlt }, style]}
      {...props}
    />
  );
}
