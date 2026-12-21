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
  /** Uma a três cores; a primeira é a predominante. */
  colors: GarmentColor[];
  styles: GarmentStyle[];
  /** Uma a três estações; "Todo ano" sempre sozinha. */
  seasons: GarmentSeason[];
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

/** Ocasião criada pelo usuário (RF19). */
export interface CustomOccasion {
  id: string;
  name: string;
  /** Estilos que combinam com a ocasião; orientam a recomendação. */
  styles: GarmentStyle[];
  createdAt: number;
}

/** Preferências pessoais usadas nas recomendações (RF14). */
export interface UserPreferences {
  favoriteStyles: GarmentStyle[];
  favoriteColors: GarmentColor[];
  avoidedColors: GarmentColor[];
  /** Recebe o aviso dos looks da semana (RF25). */
  weeklySuggestions: boolean;
}

export interface Outfit {
  id: string;
  /** "custom" quando o look usa uma ocasião personalizada. */
  occasion: Occasion | "custom";
  /** Ocasião personalizada usada (vazio se ela foi apagada depois). */
  customOccasionId?: string;
  /** Nome da ocasião personalizada, guardado no próprio look. */
  occasionName?: string;
  style: GarmentStyle;
  garmentIds: string[];
  createdAt: number;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}
