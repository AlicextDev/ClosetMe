import { describe, expect, it } from "vitest";
import { photoCacheKey, SignedUrlCache } from "../../src/lib/photoCache";

describe("photoCacheKey", () => {
  it("remove o token das URLs assinadas do Storage", () => {
    const a =
      "https://x.supabase.co/storage/v1/object/sign/garment-photos/u/p.jpg?token=abc";
    const b =
      "https://x.supabase.co/storage/v1/object/sign/garment-photos/u/p.jpg?token=xyz";
    expect(photoCacheKey(a)).toBe(photoCacheKey(b));
    expect(photoCacheKey(a)).toBe(
      "https://x.supabase.co/storage/v1/object/sign/garment-photos/u/p.jpg",
    );
  });

  it("não cria chave para fotos locais ou outras URLs", () => {
    expect(photoCacheKey("file:///tmp/foto.jpg")).toBeUndefined();
    expect(photoCacheKey("https://example.com/a.jpg?v=1")).toBeUndefined();
    expect(photoCacheKey(undefined)).toBeUndefined();
  });
});

describe("SignedUrlCache", () => {
  function setup() {
    let now = 0;
    const cache = new SignedUrlCache(60_000, 10_000, () => now);
    return { cache, advance: (ms: number) => (now += ms) };
  }

  it("reaproveita URLs válidas e pede só as que faltam", () => {
    const { cache } = setup();
    cache.store({ a: "url-a" });
    expect(cache.lookup(["a", "b", "b"])).toEqual({
      urls: { a: "url-a" },
      missing: ["b"],
    });
  });

  it("renova URLs perto de vencer", () => {
    const { cache, advance } = setup();
    cache.store({ a: "url-a" });
    advance(45_000);
    expect(cache.lookup(["a"]).missing).toEqual([]);
    advance(10_000); // faltam 5 s, menos que a margem de 10 s
    expect(cache.lookup(["a"]).missing).toEqual(["a"]);
  });

  it("esquece um caminho ou tudo", () => {
    const { cache } = setup();
    cache.store({ a: "url-a", b: "url-b" });
    cache.forget("a");
    expect(cache.lookup(["a", "b"]).missing).toEqual(["a"]);
    cache.clear();
    expect(cache.lookup(["b"]).missing).toEqual(["b"]);
  });
});
