import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { AppState, Platform } from "react-native";
import type { Database } from "../types/database";
import {
  decryptSession,
  encryptSession,
  isPlainSession,
  keyFromHex,
  keyToHex,
  KEY_BYTES,
} from "./sessionCrypto";

declare const process: { env: Record<string, string | undefined> };

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    "[ClosetMe] EXPO_PUBLIC_SUPABASE_URL ou EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY não foram carregadas. Veja .env.example.",
  );
}

// Na renderização do servidor (web) não existe window nem armazenamento.
const isServer = Platform.OS === "web" && typeof window === "undefined";

/** Navegador: o SecureStore não existe na web; usa o localStorage. */
const webStorage = {
  getItem: (key: string) => (isServer ? null : AsyncStorage.getItem(key)),
  setItem: (key: string, value: string) =>
    isServer ? undefined : AsyncStorage.setItem(key, value),
  removeItem: (key: string) =>
    isServer ? undefined : AsyncStorage.removeItem(key),
};

/**
 * Celular: a sessão fica cifrada no AsyncStorage e a chave no SecureStore
 * (Keychain no iOS, Keystore no Android). Veja src/lib/sessionCrypto.ts.
 */
const nativeStorage = {
  async getItem(key: string): Promise<string | null> {
    const stored = await AsyncStorage.getItem(key);
    if (!stored) return null;
    // Sessão de antes da criptografia: grava cifrada e segue logado.
    if (isPlainSession(stored)) {
      await nativeStorage.setItem(key, stored);
      return stored;
    }
    const keyHex = await SecureStore.getItemAsync(key);
    if (!keyHex) return null;
    try {
      const value = decryptSession(keyFromHex(keyHex), stored);
      return isPlainSession(value) ? value : null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    const encryptionKey = Crypto.getRandomBytes(KEY_BYTES);
    await SecureStore.setItemAsync(key, keyToHex(encryptionKey));
    await AsyncStorage.setItem(key, encryptSession(encryptionKey, value));
  },
  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  },
};

const sessionStorage = Platform.OS === "web" ? webStorage : nativeStorage;

export const supabase = createClient<Database>(
  supabaseUrl || "http://localhost",
  supabaseKey || "missing-key",
  {
    auth: {
      storage: sessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

/** Nome do bucket privado com as fotos das peças. */
export const GARMENT_PHOTOS_BUCKET = "garment-photos";

// No celular, renova o token só com o app em primeiro plano (recomendação do Supabase).
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
