/**
 * Алгоритм SM-2 (SuperMemo 2, P. Woźniak, 1987).
 * quality: 0–5. Ниже 3 — карточка не вспомнилась и начинается заново.
 */
export type CardState = {
  ef: number; // easiness factor, ≥ 1.3
  interval: number; // дней до следующего показа
  reps: number; // успешных повторений подряд
  due: string; // YYYY-MM-DD
};

export const DAY_MS = 24 * 60 * 60 * 1000;

export function today(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return today(new Date(y, m - 1, d + n));
}

export function newCard(now = today()): CardState {
  return { ef: 2.5, interval: 0, reps: 0, due: now };
}

export function review(card: CardState, quality: number, now = today()): CardState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { ef, interval, reps } = card;
  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ef);
  }
  ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return { ef: Number(ef.toFixed(2)), interval, reps, due: addDays(now, interval) };
}

export function isDue(card: CardState | undefined, now = today()) {
  return !card || card.due <= now;
}
