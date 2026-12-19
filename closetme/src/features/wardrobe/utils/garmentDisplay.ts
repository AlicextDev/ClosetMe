import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type React from "react";
import type { GarmentCategory } from "../../../types";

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
