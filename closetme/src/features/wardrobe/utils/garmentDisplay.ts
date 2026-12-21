import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type React from "react";
import { COLORS, SEASONS } from "../../../constants";
import type { Garment, GarmentCategory } from "../../../types";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Ícone mostrado no lugar da foto quando a peça não tem imagem. */
export function getCategoryIcon(category: GarmentCategory): IconName {
  switch (category) {
    case "top":
      return "tshirt-crew-outline";
    case "shoes":
      return "shoe-sneaker";
    case "accessory":
      return "bag-personal-outline";
    default:
      return "hanger";
  }
}

/** Ordem de exibição das peças de um look, de cima para baixo no corpo. */
export const CATEGORY_ORDER: Record<GarmentCategory, number> = {
  one_piece: 1,
  top: 2,
  bottom: 3,
  shoes: 4,
  accessory: 5,
};

/** Cores da peça por extenso, ex.: "Preta e branca". */
export function colorsLabel(garment: Pick<Garment, "colors">): string {
  return joinLabels(
    garment.colors.map((c) => COLORS.find((x) => x.id === c)?.label ?? c),
  );
}

/** Estações da peça por extenso, ex.: "Verão e meia-estação". */
export function seasonsLabel(garment: Pick<Garment, "seasons">): string {
  return joinLabels(
    garment.seasons.map((s) => SEASONS.find((x) => x.id === s)?.label ?? s),
  );
}

/** "A", "A e B", "A, B e C", com só a primeira letra maiúscula. */
function joinLabels(labels: string[]): string {
  if (labels.length === 0) return "";
  const [first, ...rest] = labels;
  const tail = rest.map((l) => l.toLowerCase());
  const all = [first, ...tail];
  return all.length === 1
    ? first
    : `${all.slice(0, -1).join(", ")} e ${all[all.length - 1]}`;
}
