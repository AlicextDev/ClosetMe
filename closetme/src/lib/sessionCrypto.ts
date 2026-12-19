import aesjs from "aes-js";

/**
 * Criptografia da sessão de login guardada no celular (AES-256 em modo CTR).
 *
 * O padrão recomendado pelo Supabase para Expo: o token (grande demais para o
 * SecureStore, limitado a ~2 KB) fica cifrado no AsyncStorage, e a chave fica
 * no SecureStore (Keychain/Keystore). Cada gravação usa uma chave nova, então
 * chave e contador nunca se repetem.
 */

export const KEY_BYTES = 32;

export function encryptSession(key: Uint8Array, value: string): string {
  const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));
  const bytes = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
  return aesjs.utils.hex.fromBytes(bytes);
}

export function decryptSession(key: Uint8Array, encryptedHex: string): string {
  const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));
  const bytes = cipher.decrypt(aesjs.utils.hex.toBytes(encryptedHex));
  return aesjs.utils.utf8.fromBytes(bytes);
}

export function keyToHex(key: Uint8Array): string {
  return aesjs.utils.hex.fromBytes(key);
}

export function keyFromHex(hex: string): Uint8Array {
  return aesjs.utils.hex.toBytes(hex);
}

/** Sessões gravadas antes da criptografia: JSON puro no AsyncStorage. */
export function isPlainSession(value: string): boolean {
  return value.trimStart().startsWith("{");
}
