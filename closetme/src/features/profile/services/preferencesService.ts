import { supabase } from "@/lib/supabase";
import type { GarmentColor, GarmentStyle, UserPreferences } from "@/types";

export const DEFAULT_PREFERENCES: UserPreferences = {
  favoriteStyles: [],
  favoriteColors: [],
  avoidedColors: [],
  weeklySuggestions: true,
};

/** Preferências do usuário; quem nunca salvou recebe os valores padrão. */
export async function getPreferences(userId: string): Promise<UserPreferences> {
  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return DEFAULT_PREFERENCES;

  return {
    favoriteStyles: data.favorite_styles as GarmentStyle[],
    favoriteColors: data.favorite_colors as GarmentColor[],
    avoidedColors: data.avoided_colors as GarmentColor[],
    weeklySuggestions: data.weekly_suggestions,
  };
}

export async function savePreferences(
  userId: string,
  prefs: UserPreferences,
): Promise<void> {
  const { error } = await supabase.from("user_preferences").upsert({
    user_id: userId,
    favorite_styles: prefs.favoriteStyles,
    favorite_colors: prefs.favoriteColors,
    avoided_colors: prefs.avoidedColors,
    weekly_suggestions: prefs.weeklySuggestions,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
