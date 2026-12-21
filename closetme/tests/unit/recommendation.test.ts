import { generateOutfitRecommendation } from "@/features/outfits/services/recommendationService";
import type { UserPreferences } from "@/types";
import { describe, expect, it } from "vitest";
import { garment, seededRandom } from "../helpers";

const base = [
  garment("top-rosa", "top", "pink", ["casual"]),
  garment("top-azul", "top", "blue", ["casual"]),
  garment("calca-preta", "bottom", "black", ["casual"]),
  garment("tenis", "shoes", "white", ["casual"]),
];
const noPrefs: UserPreferences = {
  favoriteStyles: [],
  favoriteColors: [],
  avoidedColors: [],
  weeklySuggestions: true,
};

/** Quantas vezes, em n sorteios, a peça de cima escolhida foi `id`. */
function countTop(id: string, prefs: UserPreferences | undefined, n = 2000) {
  const random = seededRandom(1);
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const r = generateOutfitRecommendation(
      base,
      ["casual"],
      "casual",
      prefs,
      random,
    );
    if (r.garments?.some((g) => g.id === id)) hits++;
  }
  return hits / n;
}

describe("recomendação de looks (RF11–RF15)", () => {
  it("monta um look completo com calçado", () => {
    const r = generateOutfitRecommendation(base, ["casual"], "casual");
    expect(r.garments?.some((g) => g.category === "shoes")).toBe(true);
    expect(r.garments?.some((g) => g.category === "top")).toBe(true);
  });

  it("avisa o que falta quando não há calçado", () => {
    const r = generateOutfitRecommendation(
      base.filter((g) => g.category !== "shoes"),
      ["casual"],
      "casual",
    );
    expect(r.missing?.[0]).toBe("Calçado");
  });

  it("cor evitada fica de fora quando há alternativa", () => {
    expect(countTop("top-rosa", { ...noPrefs, avoidedColors: ["pink"] })).toBe(
      0,
    );
  });

  it("cor evitada entra se for a única opção", () => {
    const onlyPink = base.filter((g) => g.id !== "top-azul");
    const r = generateOutfitRecommendation(onlyPink, ["casual"], "casual", {
      ...noPrefs,
      avoidedColors: ["pink"],
    });
    expect(r.garments?.some((g) => g.id === "top-rosa")).toBe(true);
  });

  it("cor favorita pesa 3x (≈75%) e sem preferências fica ≈50%", () => {
    const fav = countTop("top-azul", { ...noPrefs, favoriteColors: ["blue"] });
    expect(fav).toBeGreaterThan(0.68);
    expect(fav).toBeLessThan(0.82);
    const neutral = countTop("top-azul", undefined);
    expect(neutral).toBeGreaterThan(0.43);
    expect(neutral).toBeLessThan(0.57);
  });

  it("prioriza os estilos da ocasião personalizada", () => {
    const wardrobe = [
      ...base,
      garment("top-sport", "top", "gray", ["casual", "sporty"]),
    ];
    const random = seededRandom(7);
    for (let i = 0; i < 50; i++) {
      const r = generateOutfitRecommendation(
        wardrobe,
        ["sporty"],
        "casual",
        undefined,
        random,
      );
      expect(r.garments?.[0].id).toBe("top-sport");
    }
  });

  it("peça de várias cores: basta uma cor evitada para ficar de reserva", () => {
    const list = [
      garment("top-listrado", "top", ["white", "red"], ["casual"]),
      garment("top-branco", "top", "white", ["casual"]),
      garment("calca", "bottom", "black", ["casual"]),
      garment("tenis", "shoes", "white", ["casual"]),
    ];
    const prefs = { ...noPrefs, avoidedColors: ["red" as const] };
    for (let i = 0; i < 20; i++) {
      const r = generateOutfitRecommendation(list, ["casual"], "casual", prefs);
      expect(r.garments?.[0].id).toBe("top-branco");
    }
  });

  it("parte de baixo combina se repetir qualquer cor da parte de cima", () => {
    const list = [
      garment("top-azul-rosa", "top", ["blue", "pink"], ["casual"]),
      garment("saia-rosa", "bottom", "pink", ["casual"]),
      garment("calca-verde", "bottom", "green", ["casual"]),
      garment("tenis", "shoes", "white", ["casual"]),
    ];
    for (let i = 0; i < 20; i++) {
      const r = generateOutfitRecommendation(list, ["casual"], "casual");
      expect(r.garments?.[1].id).toBe("saia-rosa");
    }
  });
});
