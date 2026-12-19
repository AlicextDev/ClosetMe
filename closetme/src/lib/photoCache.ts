/**
 * Cache das fotos privadas do Storage.
 *
 * As fotos ficam num bucket privado e são exibidas por URLs assinadas, que
 * mudam a cada geração (o token vai na query string). Sem cuidado, o cache de
 * imagens trata cada URL nova como uma foto nova e baixa tudo de novo. Aqui:
 * - `photoCacheKey` dá à foto uma chave estável (a URL sem o token);
 * - `SignedUrlCache` reaproveita URLs ainda válidas em vez de pedir outras.
 *
 * O caminho da foto muda quando ela é trocada (veja uploadGarmentPhoto), então
 * a chave estável nunca mostra uma foto antiga.
 */

const SIGNED_PATH = "/storage/v1/object/sign/";

/** Chave de cache estável para uma URL assinada do Storage; senão, undefined. */
export function photoCacheKey(uri: string | undefined): string | undefined {
  if (!uri || !uri.includes(SIGNED_PATH)) return undefined;
  return uri.split("?")[0];
}

interface Entry {
  url: string;
  expiresAt: number;
}

export class SignedUrlCache {
  private entries = new Map<string, Entry>();

  /**
   * @param ttlMs validade das URLs geradas.
   * @param marginMs URLs que vencem em menos que isso são renovadas.
   */
  constructor(
    private ttlMs: number,
    private marginMs: number,
    private now: () => number = Date.now,
  ) {}

  /** URLs válidas já em cache e os caminhos que precisam de URL nova. */
  lookup(paths: string[]): { urls: Record<string, string>; missing: string[] } {
    const urls: Record<string, string> = {};
    const missing: string[] = [];
    const limit = this.now() + this.marginMs;
    for (const path of new Set(paths)) {
      const entry = this.entries.get(path);
      if (entry && entry.expiresAt > limit) urls[path] = entry.url;
      else missing.push(path);
    }
    return { urls, missing };
  }

  store(urls: Record<string, string>): void {
    const expiresAt = this.now() + this.ttlMs;
    for (const [path, url] of Object.entries(urls)) {
      this.entries.set(path, { url, expiresAt });
    }
  }

  forget(path: string): void {
    this.entries.delete(path);
  }

  clear(): void {
    this.entries.clear();
  }
}
