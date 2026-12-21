import type {
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentSeason,
  GarmentStyle,
} from "@/types";

/** Filtros do guarda-roupa (RF08). Lista vazia = sem filtro naquele atributo. */
export interface GarmentFilters {
  categories: GarmentCategory[];
  colors: GarmentColor[];
  styles: GarmentStyle[];
  seasons: GarmentSeason[];
}

export const EMPTY_FILTERS: GarmentFilters = {
  categories: [],
  colors: [],
  styles: [],
  seasons: [],
};

/** Minúsculas e sem acentos, para "calca" encontrar "Calça". */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Quantos atributos têm filtro ativo (a busca por texto não conta). */
export function countActiveFilters(filters: GarmentFilters): number {
  return (
    filters.categories.length +
    filters.colors.length +
    filters.styles.length +
    filters.seasons.length
  );
}

/**
 * Busca por texto no nome (RF07) e filtros por atributo (RF08).
 * Dentro de um atributo vale qualquer valor marcado (OU);
 * entre atributos, todos precisam bater (E).
 * A estação "Todo ano" atende a qualquer estação filtrada.
 */
export function filterGarments(
  garments: Garment[],
  search: string,
  filters: GarmentFilters,
): Garment[] {
  const terms = normalizeText(search).split(/\s+/).filter(Boolean);

  return garments.filter((g) => {
    if (terms.length > 0) {
      const name = normalizeText(g.name);
      if (!terms.every((t) => name.includes(t))) return false;
    }
    if (
      filters.categories.length > 0 &&
      !filters.categories.includes(g.category)
    ) {
      return false;
    }
    if (
      filters.colors.length > 0 &&
      !g.colors.some((c) => filters.colors.includes(c))
    ) {
      return false;
    }
    if (
      filters.styles.length > 0 &&
      !g.styles.some((s) => filters.styles.includes(s))
    ) {
      return false;
    }
    if (
      filters.seasons.length > 0 &&
      !g.seasons.includes("all_year") &&
      !g.seasons.some((s) => filters.seasons.includes(s))
    ) {
      return false;
    }
    return true;
  });
}

/** Liga ou desliga um valor numa lista de filtros. */
export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}
