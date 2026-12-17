import { OCCASION_STYLE_RULES, OCCASIONS, STYLES } from "@/constants";
import type {
  CustomOccasion,
  Garment,
  GarmentStyle,
  Occasion,
  UserPreferences,
} from "@/types";
import { generateOutfitRecommendation } from "./recommendationService";

export const WEEKDAY_LABELS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];

export interface WeeklyLook {
  /** 0 = segunda ... 6 = domingo. */
  day: number;
  occasion: Occasion | "custom";
  occasionName?: string;
  customOccasionId?: string;
  style: GarmentStyle;
  garments: Garment[];
}

/** Segunda-feira (00:00, horário local) da semana da data. */
export function getWeekStart(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

/** Hash simples de texto para semente (FNV-1a). */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Gerador pseudoaleatório com semente (mulberry32). */
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type OccasionOption = {
  occasion: Occasion | "custom";
  occasionName?: string;
  customOccasionId?: string;
  styles: GarmentStyle[];
};

/**
 * Looks da semana (RF25 / UC16): um por dia, de segunda a domingo.
 * A semente é o usuário + a semana, então os looks ficam iguais durante a
 * semana inteira (enquanto o guarda-roupa não mudar) e mudam na semana seguinte.
 * Dias úteis usam ocasiões padrão; o fim de semana usa "Passeio" e as
 * ocasiões personalizadas. Estilos favoritos são tentados primeiro.
 */
export function generateWeeklyLooks(
  userId: string,
  garments: Garment[],
  preferences: UserPreferences,
  customOccasions: CustomOccasion[],
  now: Date = new Date(),
): WeeklyLook[] {
  const weekStart = getWeekStart(now);
  const random = seededRandom(
    hash(`${userId}:${weekStart.toISOString().slice(0, 10)}`),
  );

  const builtin = (id: Occasion): OccasionOption => ({
    occasion: id,
    styles: OCCASION_STYLE_RULES[id],
  });
  const weekdayOptions = [builtin("work"), builtin("study")];
  const weekendOptions: OccasionOption[] = [
    builtin("leisure"),
    ...customOccasions.map((c) => ({
      occasion: "custom" as const,
      occasionName: c.name,
      customOccasionId: c.id,
      styles: c.styles,
    })),
  ];

  const looks: WeeklyLook[] = [];
  const seen = new Set<string>();

  for (let day = 0; day < 7; day++) {
    const pool = day < 5 ? weekdayOptions : weekendOptions;
    const option = pool[Math.floor(random() * pool.length)];

    const favorites = shuffle(
      preferences.favoriteStyles.filter((s) => option.styles.includes(s)),
      random,
    );
    const styleOrder = [
      ...favorites,
      ...shuffle(option.styles, random),
      ...shuffle(
        STYLES.map((s) => s.id),
        random,
      ),
    ].filter((s, i, list) => list.indexOf(s) === i);

    let chosen: WeeklyLook | null = null;
    let fallback: WeeklyLook | null = null;
    // Procura um look ainda não usado na semana, passando por todos os estilos;
    // só repete um look se não houver outra combinação possível.
    for (const style of styleOrder) {
      for (let attempt = 0; attempt < 6 && !chosen; attempt++) {
        const result = generateOutfitRecommendation(
          garments,
          option.styles,
          style,
          preferences,
          random,
        );
        if (!result.success || !result.garments) break;
        const look: WeeklyLook = {
          day,
          occasion: option.occasion,
          occasionName: option.occasionName,
          customOccasionId: option.customOccasionId,
          style,
          garments: result.garments,
        };
        const key = result.garments
          .map((g) => g.id)
          .sort()
          .join(",");
        if (seen.has(key)) {
          fallback ??= look;
          continue;
        }
        seen.add(key);
        chosen = look;
      }
      if (chosen) break;
    }
    chosen ??= fallback;

    if (chosen) looks.push(chosen);
  }

  return looks;
}

/** Nome da ocasião de um look semanal. */
export function getWeeklyOccasionLabel(look: WeeklyLook): string {
  if (look.occasion === "custom") return look.occasionName || "Ocasião";
  return OCCASIONS.find((o) => o.id === look.occasion)?.label ?? look.occasion;
}
