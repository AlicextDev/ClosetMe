import {
  generateWeeklyLooks,
  getWeekStart,
} from "@/features/outfits/services/weeklyLooksService";
import type { CustomOccasion, UserPreferences } from "@/types";
import { describe, expect, it } from "vitest";
import { garment } from "../helpers";

const wardrobe = [
  garment("t1", "top", "white", ["casual", "elegant"]),
  garment("t2", "top", "blue", ["casual"]),
  garment("t3", "top", "black", ["sporty", "casual"]),
  garment("b1", "bottom", "black", ["casual", "elegant"]),
  garment("b2", "bottom", "beige", ["casual", "sporty"]),
  garment("v1", "one_piece", "red", ["elegant"]),
  garment("s1", "shoes", "white", ["casual", "sporty"]),
  garment("s2", "shoes", "black", ["elegant", "casual"]),
  garment("a1", "accessory", "gray", ["casual", "elegant"]),
];
const prefs: UserPreferences = {
  favoriteStyles: [],
  favoriteColors: [],
  avoidedColors: [],
  weeklySuggestions: true,
};
const wednesday = new Date(2026, 11, 16, 15);
const week = generateWeeklyLooks("u1", wardrobe, prefs, [], wednesday);

describe("looks da semana (RF25)", () => {
  it("a semana começa na segunda, inclusive para o domingo", () => {
    expect(getWeekStart(wednesday).getDay()).toBe(1);
    expect(getWeekStart(wednesday).getDate()).toBe(14);
    expect(getWeekStart(new Date(2026, 11, 20, 10)).getDate()).toBe(14);
  });

  it("gera 7 looks, de segunda a domingo", () => {
    expect(week.map((l) => l.day)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("dias úteis são trabalho/estudo e o fim de semana é passeio", () => {
    expect(
      week.slice(0, 5).every((l) => ["work", "study"].includes(l.occasion)),
    ).toBe(true);
    expect(week.slice(5).every((l) => l.occasion === "leisure")).toBe(true);
  });

  it("todo look tem calçado", () => {
    expect(
      week.every((l) => l.garments.some((g) => g.category === "shoes")),
    ).toBe(true);
  });

  it("os looks se repetem pouco", () => {
    const keys = week.map((l) =>
      l.garments
        .map((g) => g.id)
        .sort()
        .join(","),
    );
    expect(new Set(keys).size).toBeGreaterThanOrEqual(5);
  });

  it("são os mesmos durante a semana e mudam na seguinte", () => {
    const sameWeek = generateWeeklyLooks(
      "u1",
      wardrobe,
      prefs,
      [],
      new Date(2026, 11, 18, 8),
    );
    const nextWeek = generateWeeklyLooks(
      "u1",
      wardrobe,
      prefs,
      [],
      new Date(2026, 11, 22, 8),
    );
    expect(sameWeek).toEqual(week);
    expect(nextWeek).not.toEqual(week);
  });

  it("cada usuário recebe looks diferentes", () => {
    expect(
      generateWeeklyLooks("u2", wardrobe, prefs, [], wednesday),
    ).not.toEqual(week);
  });

  it("a ocasião personalizada aparece no fim de semana", () => {
    const custom: CustomOccasion[] = [
      { id: "c1", name: "Academia", styles: ["sporty"], createdAt: 0 },
    ];
    const seen = Array.from({ length: 10 }, (_, wk) =>
      generateWeeklyLooks(
        "u1",
        wardrobe,
        prefs,
        custom,
        new Date(2026, 11, 14 + wk * 7, 9),
      ),
    ).some((looks) =>
      looks.some(
        (l) =>
          l.occasion === "custom" &&
          l.occasionName === "Academia" &&
          l.day >= 5,
      ),
    );
    expect(seen).toBe(true);
  });

  it("sem peças suficientes não gera looks", () => {
    const noShoes = wardrobe.filter((g) => g.category !== "shoes");
    expect(generateWeeklyLooks("u1", noShoes, prefs, [], wednesday)).toEqual(
      [],
    );
    expect(generateWeeklyLooks("u1", [], prefs, [], wednesday)).toEqual([]);
  });
});
