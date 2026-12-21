import type {
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentStyle,
} from "@/types";

/** Peça mínima para os testes. */
export function garment(
  id: string,
  category: GarmentCategory,
  color: GarmentColor | GarmentColor[],
  styles: GarmentStyle[],
  season: Garment["seasons"][number] | Garment["seasons"] = "all_year",
): Garment {
  return {
    id,
    name: id,
    category,
    colors: Array.isArray(color) ? color : [color],
    styles,
    seasons: Array.isArray(season) ? season : [season],
    photoUrl: "",
    createdAt: 0,
  } as Garment;
}

/** Gerador pseudoaleatório com semente: testes de sorteio sempre iguais. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
