import { describe, expect, it } from "vitest";
import {
  decryptSession,
  encryptSession,
  isPlainSession,
  keyFromHex,
  keyToHex,
  KEY_BYTES,
} from "../../src/lib/sessionCrypto";

function randomKey(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(KEY_BYTES));
}

const session = JSON.stringify({
  access_token: "abc.def.ghi",
  refresh_token: "r3fr3sh",
  user: { email: "pessoa@exemplo.com", name: "Ação çãõ" },
});

describe("sessionCrypto", () => {
  it("cifra e decifra a sessão, inclusive acentos", () => {
    const key = randomKey();
    const encrypted = encryptSession(key, session);
    expect(encrypted).not.toContain("access_token");
    expect(encrypted).toMatch(/^[0-9a-f]+$/);
    expect(decryptSession(key, encrypted)).toBe(session);
  });

  it("não decifra com outra chave", () => {
    const encrypted = encryptSession(randomKey(), session);
    expect(decryptSession(randomKey(), encrypted)).not.toBe(session);
  });

  it("chaves diferentes geram textos cifrados diferentes", () => {
    expect(encryptSession(randomKey(), session)).not.toBe(
      encryptSession(randomKey(), session),
    );
  });

  it("converte a chave para hex e de volta", () => {
    const key = randomKey();
    const hex = keyToHex(key);
    expect(hex).toHaveLength(KEY_BYTES * 2);
    expect(Array.from(keyFromHex(hex))).toEqual(Array.from(key));
  });

  it("reconhece sessões antigas, gravadas sem criptografia", () => {
    expect(isPlainSession(session)).toBe(true);
    expect(isPlainSession(encryptSession(randomKey(), session))).toBe(false);
  });
});
