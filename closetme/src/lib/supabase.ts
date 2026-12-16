import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import type { Database } from "../types/database";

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

const sessionStorage = {
  getItem: (key: string) => (isServer ? null : AsyncStorage.getItem(key)),
  setItem: (key: string, value: string) =>
    isServer ? undefined : AsyncStorage.setItem(key, value),
  removeItem: (key: string) =>
    isServer ? undefined : AsyncStorage.removeItem(key),
};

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
