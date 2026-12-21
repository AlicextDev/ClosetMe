import { describe, expect, it } from "vitest";
import { normalizeRotation } from "../../src/features/wardrobe/utils/photoRotation";

describe("normalizeRotation", () => {
  it("aceita os giros de 90 em 90 graus", () => {
    expect(normalizeRotation(90)).toBe(90);
    expect(normalizeRotation("180")).toBe(180);
    expect(normalizeRotation(270)).toBe(270);
    expect(normalizeRotation(0)).toBe(0);
  });

  it("não gira quando o valor é desconhecido", () => {
    expect(normalizeRotation(45)).toBe(0);
    expect(normalizeRotation(-90)).toBe(0);
    expect(normalizeRotation(undefined)).toBe(0);
    expect(normalizeRotation("abc")).toBe(0);
  });
});
