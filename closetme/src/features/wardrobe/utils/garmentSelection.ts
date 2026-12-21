import type { GarmentColor, GarmentSeason } from "../../../types";

/** Máximo de cores por peça (o banco confere o mesmo limite). */
export const MAX_COLORS = 3;

/**
 * Marca ou desmarca uma cor. A ordem é a da escolha: a primeira é a
 * predominante. Passando do limite, a cor nova não entra.
 */
export function toggleColor(
  list: GarmentColor[],
  color: GarmentColor,
): GarmentColor[] {
  if (list.includes(color)) return list.filter((c) => c !== color);
  return list.length >= MAX_COLORS ? list : [...list, color];
}

/**
 * Marca ou desmarca uma estação. "Todo ano" já vale para todas, então fica
 * sozinha: escolhê-la limpa as outras, e escolher outra tira "Todo ano".
 */
export function toggleSeason(
  list: GarmentSeason[],
  season: GarmentSeason,
): GarmentSeason[] {
  if (list.includes(season)) return list.filter((s) => s !== season);
  if (season === "all_year") return ["all_year"];
  return [...list.filter((s) => s !== "all_year"), season];
}
