export type GarmentCategory =
  | "top"
  | "bottom"
  | "one_piece"
  | "shoes"
  | "accessory";

export type GarmentStyle =
  | "casual"
  | "elegant"
  | "sporty"
  | "minimalist"
  | "creative";

export type Occasion = "work" | "leisure" | "study";

export type GarmentSeason = "summer" | "winter" | "mid_season" | "all_year";

export type GarmentColor =
  | "black"
  | "white"
  | "gray"
  | "beige"
  | "brown"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "pink";

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  color: GarmentColor;
  styles: GarmentStyle[];
  season: GarmentSeason;
  /** Tamanho livre ("P", "M", "42", "Único"...); opcional. */
  size?: string;
  /** URL temporária (assinada) para exibir a foto; vazia se a peça não tiver foto. */
  photoUrl: string;
  /** Caminho da foto no bucket "garment-photos" do Supabase Storage. */
  photoPath?: string;
  createdAt: number;
}

/** Atributos que o usuário preenche ao cadastrar ou editar uma peça. */
export type GarmentInput = Omit<
  Garment,
  "id" | "createdAt" | "photoUrl" | "photoPath"
>;

export interface Outfit {
  id: string;
  occasion: Occasion;
  style: GarmentStyle;
  garmentIds: string[];
  createdAt: number;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}
