import { NEUTRAL_COLORS, STYLES } from "@/constants";
import type { Garment, GarmentStyle, UserPreferences } from "@/types";

export interface RecommendationResult {
  success: boolean;
  garments?: Garment[];
  missing?: string[];
  message?: string;
}

type Random = () => number;

/** Peças com cor ou estilo favoritos têm 3x mais chance de serem escolhidas. */
function weightedPick(
  items: Garment[],
  prefs: UserPreferences | undefined,
  random: Random,
): Garment {
  const weights = items.map((g) => {
    if (!prefs) return 1;
    const favorite =
      g.colors.some((c) => prefs.favoriteColors.includes(c)) ||
      g.styles.some((s) => prefs.favoriteStyles.includes(s));
    return favorite ? 3 : 1;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Gera um look com as peças do usuário (RF15).
 * - occasionStyles: estilos que combinam com a ocasião (padrão ou personalizada);
 * - preferences (RF14): cores evitadas ficam de fora sempre que houver
 *   alternativa, e cores/estilos favoritos são priorizados.
 */
export function generateOutfitRecommendation(
  garments: Garment[],
  occasionStyles: GarmentStyle[],
  chosenStyle: GarmentStyle,
  preferences?: UserPreferences,
  random: Random = Math.random,
): RecommendationResult {
  const styleLabel =
    STYLES.find((s) => s.id === chosenStyle)?.label || chosenStyle;

  // Toda peça que possuir o estilo escolhido pode ser utilizada
  const eligibleGarments = garments.filter((g) =>
    g.styles.includes(chosenStyle),
  );

  const avoided = preferences?.avoidedColors ?? [];
  const prioritize = (list: Garment[]) => {
    // Cores evitadas só entram se não houver outra opção. Basta uma das
    // cores da peça ser evitada para ela ficar de reserva.
    const withoutAvoided = list.filter(
      (g) => !g.colors.some((c) => avoided.includes(c)),
    );
    const base = withoutAvoided.length > 0 ? withoutAvoided : list;
    // Prefere peças com afinidade com a ocasião, mas aceita todas do estilo.
    const preferred = base.filter((g) =>
      g.styles.some((s) => occasionStyles.includes(s)),
    );
    return preferred.length > 0 ? preferred : base;
  };

  const byCategory = (cat: Garment["category"]) =>
    prioritize(eligibleGarments.filter((g) => g.category === cat));

  const tops = byCategory("top");
  const bottoms = byCategory("bottom");
  const onePieces = byCategory("one_piece");
  const shoes = byCategory("shoes");
  const accessories = byCategory("accessory");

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

  const pick = (list: Garment[]) => weightedPick(list, preferences, random);
  const selectedShoes = pick(shoes);
  const outfitGarments: Garment[] = [];

  const useOnePiece = hasOnePiece && (!hasTopAndBottom || random() < 0.4);

  if (useOnePiece) {
    outfitGarments.push(pick(onePieces), selectedShoes);
  } else {
    const chosenTop = pick(tops);

    // Peça só de cores neutras combina com tudo; com cor, a parte de baixo
    // precisa repetir uma das cores dela ou ser neutra.
    const isNeutral = (g: Garment) =>
      g.colors.every((c) => NEUTRAL_COLORS.includes(c));
    const compatibleBottoms = isNeutral(chosenTop)
      ? bottoms
      : bottoms.filter(
          (b) =>
            isNeutral(b) || b.colors.some((c) => chosenTop.colors.includes(c)),
        );

    outfitGarments.push(
      chosenTop,
      pick(compatibleBottoms.length > 0 ? compatibleBottoms : bottoms),
      selectedShoes,
    );
  }

  if (accessories.length > 0) {
    outfitGarments.push(pick(accessories));
  }

  return {
    success: true,
    garments: outfitGarments,
  };
}
