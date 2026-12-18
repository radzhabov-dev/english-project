import type { Section } from "./schemas";

export const SECTION_LABELS: Record<Section, { ru: string; icon: string }> = {
  grammar: { ru: "Грамматика", icon: "📐" },
  vocabulary: { ru: "Лексика", icon: "🗂️" },
  phonetics: { ru: "Фонетика", icon: "👄" },
  spelling: { ru: "Орфография", icon: "✏️" },
  reading: { ru: "Чтение", icon: "📖" },
  listening: { ru: "Аудирование", icon: "🎧" },
  writing: { ru: "Письмо", icon: "📝" },
  speaking: { ru: "Говорение", icon: "🗣️" },
};

export const unitKey = (level: string, unit: number) => `${level.toLowerCase()}-u${String(unit).padStart(2, "0")}`;
export const testKey = (level: string, unit: number) => `${unitKey(level, unit)}-test`;
