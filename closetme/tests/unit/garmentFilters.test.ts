import {
  countActiveFilters,
  EMPTY_FILTERS,
  filterGarments,
  toggleValue,
} from "@/features/wardrobe/utils/garmentFilters";
import { describe, expect, it } from "vitest";
import { garment } from "../helpers";

const all = [
  garment("Calça jeans azul", "bottom", "blue", ["casual"]),
  garment("Camisa Social", "top", "white", ["elegant"], "mid_season"),
  garment("Bermuda", "bottom", "beige", ["casual", "sporty"], "summer"),
  garment("Casaco de lã", "top", "gray", ["elegant", "minimalist"], "winter"),
];
const ids = (list: { id: string }[]) => list.map((g) => g.id);

describe("busca e filtros do guarda-roupa (RF07, RF08)", () => {
  it("sem filtros devolve tudo", () => {
    expect(ids(filterGarments(all, "", EMPTY_FILTERS))).toEqual(ids(all));
  });

  it("busca ignora acentos e maiúsculas", () => {
    expect(ids(filterGarments(all, "CALCA", EMPTY_FILTERS))).toEqual([
      "Calça jeans azul",
    ]);
  });

  it("busca com várias palavras fora de ordem", () => {
    expect(ids(filterGarments(all, "azul jeans", EMPTY_FILTERS))).toEqual([
      "Calça jeans azul",
    ]);
  });

  it("busca parcial", () => {
    expect(ids(filterGarments(all, "ca", EMPTY_FILTERS))).toEqual([
      "Calça jeans azul",
      "Camisa Social",
      "Casaco de lã",
    ]);
  });

  it("valores do mesmo filtro somam (OU)", () => {
    const r = filterGarments(all, "", {
      ...EMPTY_FILTERS,
      colors: ["blue", "beige"],
    });
    expect(ids(r)).toEqual(["Calça jeans azul", "Bermuda"]);
  });

  it("filtros diferentes se combinam (E)", () => {
    const r = filterGarments(all, "", {
      ...EMPTY_FILTERS,
      categories: ["top"],
      styles: ["elegant"],
      seasons: ["winter"],
    });
    expect(ids(r)).toEqual(["Casaco de lã"]);
  });

  it("estação inclui peças de todo ano", () => {
    const r = filterGarments(all, "", {
      ...EMPTY_FILTERS,
      seasons: ["summer"],
    });
    expect(ids(r)).toEqual(["Calça jeans azul", "Bermuda"]);
  });

  it("busca sem resultado", () => {
    expect(filterGarments(all, "vestido", EMPTY_FILTERS)).toEqual([]);
  });

  it("conta filtros ativos e alterna valores", () => {
    expect(
      countActiveFilters({
        ...EMPTY_FILTERS,
        colors: ["blue", "red"],
        seasons: ["summer"],
      }),
    ).toBe(3);
    expect(toggleValue(toggleValue(["a"], "b"), "a")).toEqual(["b"]);
  });

  it("peça de várias cores e estações aparece por qualquer uma delas", () => {
    const list = [
      garment(
        "Blusa listrada",
        "top",
        ["black", "white"],
        ["casual"],
        ["summer", "mid_season"],
      ),
    ];
    const byColor = filterGarments(list, "", {
      ...EMPTY_FILTERS,
      colors: ["white"],
    });
    const bySeason = filterGarments(list, "", {
      ...EMPTY_FILTERS,
      seasons: ["mid_season"],
    });
    const other = filterGarments(list, "", {
      ...EMPTY_FILTERS,
      seasons: ["winter"],
    });
    expect(ids(byColor)).toEqual(["Blusa listrada"]);
    expect(ids(bySeason)).toEqual(["Blusa listrada"]);
    expect(ids(other)).toEqual([]);
  });
});
