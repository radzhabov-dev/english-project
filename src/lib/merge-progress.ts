import type { ProgressData } from "@/store/progress";

const ratio = (r: { score: number; total: number }) => (r.total ? r.score / r.total : 0);

function mergeBest<T extends { score: number; total: number }>(a: Record<string, T>, b: Record<string, T>) {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || ratio(v) > ratio(out[k])) out[k] = v;
  return out;
}

/**
 * Объединяет два снимка прогресса (браузер и сервер) без потерь:
 * лучшие результаты уроков и тестов, все дни активности, более «продвинутые» карточки,
 * последние версии STAR-историй, ошибки — объединением по ключу.
 */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const cards = { ...a.cards };
  for (const [w, c] of Object.entries(b.cards)) {
    const cur = cards[w];
    // Более поздний срок повтора = карточка повторялась позже или успешнее.
    if (!cur || c.due > cur.due || (c.due === cur.due && c.reps > cur.reps)) cards[w] = c;
  }

  const stories = new Map(a.stories.map((s) => [s.id, s]));
  for (const s of b.stories) {
    const cur = stories.get(s.id);
    if (!cur || s.updatedAt > cur.updatedAt) stories.set(s.id, s);
  }

  const mistakes = new Map(a.mistakes.map((m) => [m.key, m]));
  for (const m of b.mistakes) if (!mistakes.has(m.key)) mistakes.set(m.key, m);

  const placement =
    !a.placement ? b.placement : !b.placement ? a.placement : b.placement.at > a.placement.at ? b.placement : a.placement;

  // Незаконченные действия: по каждому ключу — более свежий черновик.
  const drafts = { ...(a.drafts ?? {}) };
  for (const [k, d] of Object.entries(b.drafts ?? {})) if (!drafts[k] || d.at > drafts[k].at) drafts[k] = d;

  return {
    placement,
    drafts,
    lessons: mergeBest(a.lessons, b.lessons),
    tests: mergeBest(a.tests, b.tests),
    activeDays: [...new Set([...a.activeDays, ...b.activeDays])].sort().slice(-400),
    cards,
    stories: [...stories.values()].sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)),
    mistakes: [...mistakes.values()].sort((x, y) => y.at.localeCompare(x.at)).slice(0, 200),
  };
}
