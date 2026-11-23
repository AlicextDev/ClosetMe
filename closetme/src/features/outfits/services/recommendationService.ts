import { NEUTRAL_COLORS, OCCASION_STYLE_RULES, STYLES } from "@/constants";
import type { Garment, GarmentStyle, Occasion } from "@/types";

export interface RecommendationResult {
  success: boolean;
  garments?: Garment[];
  missing?: string[];
  message?: string;
}

function pickRandom<T>(items: T[]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

export function generateOutfitRecommendation(
  garments: Garment[],
  occasion: Occasion,
  chosenStyle: GarmentStyle,
): RecommendationResult {
  const styleLabel =
    STYLES.find((s) => s.id === chosenStyle)?.label || chosenStyle;
  const occasionPreferredStyles = OCCASION_STYLE_RULES[occasion] || [];

  // Toda peça que possuir o estilo escolhido pode ser utilizada
  const eligibleGarments = garments.filter((g) =>
    g.styles.includes(chosenStyle),
  );

  // Prioriza peças que também tenham afinidade com a ocasião, mas aceita todas do estilo escolhido
  const prioritize = (list: Garment[]) => {
    const preferred = list.filter((g) =>
      g.styles.some((s) => occasionPreferredStyles.includes(s)),
    );
    return preferred.length > 0 ? preferred : list;
  };

  const tops = prioritize(eligibleGarments.filter((g) => g.category === "top"));
  const bottoms = prioritize(
    eligibleGarments.filter((g) => g.category === "bottom"),
  );
  const onePieces = prioritize(
    eligibleGarments.filter((g) => g.category === "one_piece"),
  );
  const shoes = prioritize(
    eligibleGarments.filter((g) => g.category === "shoes"),
  );
  const accessories = prioritize(
    eligibleGarments.filter((g) => g.category === "accessory"),
  );

  if (shoes.length === 0) {
    return {
      success: false,
      missing: ["Calçado"],
      message: `Falta cadastrar pelo menos um calçado no estilo ${styleLabel}.`,
    };
  }

  const hasTopAndBottom = tops.length > 0 && bottoms.length > 0;
  const hasOnePiece = onePieces.length > 0;

  if (!hasTopAndBottom && !hasOnePiece) {
    const missingItems: string[] = [];
    if (tops.length === 0 && onePieces.length === 0) {
      missingItems.push("Parte de cima ou Peça inteira");
    }
    if (bottoms.length === 0 && onePieces.length === 0) {
      missingItems.push("Parte de baixo");
    }

    return {
      success: false,
      missing: missingItems,
      message: `Faltam peças no estilo ${styleLabel}: ${missingItems.join(", ")}.`,
    };
  }

  const selectedShoes = pickRandom(shoes);
  const outfitGarments: Garment[] = [];

  const useOnePiece = hasOnePiece && (!hasTopAndBottom || Math.random() < 0.4);

  if (useOnePiece) {
    outfitGarments.push(pickRandom(onePieces), selectedShoes);
  } else {
    const chosenTop = pickRandom(tops);

    const compatibleBottoms = NEUTRAL_COLORS.includes(chosenTop.color)
      ? bottoms
      : bottoms.filter(
          (b) =>
            b.color === chosenTop.color || NEUTRAL_COLORS.includes(b.color),
        );

    const chosenBottom =
      compatibleBottoms.length > 0
        ? pickRandom(compatibleBottoms)
        : pickRandom(bottoms);

    outfitGarments.push(chosenTop, chosenBottom, selectedShoes);
  }

  if (accessories.length > 0) {
    outfitGarments.push(pickRandom(accessories));
  }

  return {
    success: true,
    garments: outfitGarments,
  };
}
