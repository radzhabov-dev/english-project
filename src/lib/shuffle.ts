/** Детерминированное перемешивание — одинаковое на сервере и клиенте. */
export function shuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Пары с естественным порядком (True / False) не перемешиваем. */
const FIXED_ORDER = [
  ["True", "False"],
  ["Yes", "No"],
  ["Да", "Нет"],
];

/** Варианты ответа в случайном (но стабильном) порядке, чтобы правильный не угадывался по позиции. */
export function shuffleOptions(options: readonly string[], seed: string): string[] {
  const fixed = FIXED_ORDER.find((set) => options.length === set.length && options.every((o) => set.includes(o)));
  return fixed ? [...fixed] : shuffle(options, seed);
}
