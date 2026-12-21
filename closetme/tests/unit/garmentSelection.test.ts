import { describe, expect, it } from "vitest";
import {
  colorsLabel,
  seasonsLabel,
} from "../../src/features/wardrobe/utils/garmentDisplay";
import {
  toggleColor,
  toggleSeason,
} from "../../src/features/wardrobe/utils/garmentSelection";

describe("toggleColor", () => {
  it("marca na ordem da escolha e desmarca", () => {
    expect(toggleColor([], "black")).toEqual(["black"]);
    expect(toggleColor(["black"], "white")).toEqual(["black", "white"]);
    expect(toggleColor(["black", "white"], "black")).toEqual(["white"]);
  });

  it("não passa de 3 cores", () => {
    expect(toggleColor(["black", "white", "red"], "blue")).toEqual([
      "black",
      "white",
      "red",
    ]);
  });
});

describe("toggleSeason", () => {
  it("permite várias estações", () => {
    expect(toggleSeason(["summer"], "mid_season")).toEqual([
      "summer",
      "mid_season",
    ]);
  });

  it("Todo ano fica sozinha", () => {
    expect(toggleSeason(["summer", "winter"], "all_year")).toEqual([
      "all_year",
    ]);
    expect(toggleSeason(["all_year"], "winter")).toEqual(["winter"]);
  });
});

describe("rótulos", () => {
  it("junta as cores e as estações por extenso", () => {
    expect(colorsLabel({ colors: ["black"] })).toBe("Preta");
    expect(colorsLabel({ colors: ["black", "white"] })).toBe("Preta e branca");
    expect(seasonsLabel({ seasons: ["summer", "winter", "mid_season"] })).toBe(
      "Verão, inverno e meia-estação",
    );
  });
});
