"use client";

import { ACCENTS, DEFAULT_APPEARANCE, TEXT_SIZES, setAppearance, useAppearance, useIsDark } from "@/lib/appearance";
import { ACCENT_LABELS, SWATCH, THEME_OPTIONS } from "./theme-toggle";
import { Button, Card } from "./ui";

const TEXT_LABELS: Record<(typeof TEXT_SIZES)[number], string> = { sm: "Мелкий", md: "Обычный", lg: "Крупный", xl: "Очень крупный" };

function Choice({
  checked,
  onSelect,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm ${
        checked ? "border-accent bg-accent-soft font-medium" : "border-line text-muted hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

/** Блок «Оформление» в профиле: тема, акцент, размер текста, анимации. Всё хранится в localStorage. */
export function AppearanceSettings() {
  const a = useAppearance();
  const dark = useIsDark();
  return (
    <Card id="appearance" className="scroll-mt-20">
      <h2 className="mb-4 text-lg font-semibold">Оформление</h2>

      <h3 className="mb-2 text-sm font-medium">Тема</h3>
      <div role="radiogroup" aria-label="Тема" className="mb-1 grid grid-cols-3 gap-2">
        {THEME_OPTIONS.map((t) => (
          <Choice key={t.id} checked={a.theme === t.id} onSelect={() => setAppearance({ theme: t.id })}>
            <span aria-hidden>{t.icon}</span> {t.label}
          </Choice>
        ))}
      </div>
      <p className="mb-5 text-sm text-muted">
        {a.theme === "system"
          ? `Сейчас ${dark ? "тёмная" : "светлая"}: переключится сама, когда сменится тема системы.`
          : "Быстрое переключение светлой и тёмной: Alt+T."}
      </p>

      <h3 className="mb-2 text-sm font-medium">Акцентный цвет</h3>
      <div role="radiogroup" aria-label="Акцентный цвет" className="mb-5 flex flex-wrap gap-2">
        {ACCENTS.map((c) => (
          <Choice key={c} checked={a.accent === c} onSelect={() => setAppearance({ accent: c })}>
            <span aria-hidden className="size-4 rounded-full" style={{ background: SWATCH[c][dark ? 1 : 0] }} />
            {ACCENT_LABELS[c]}
          </Choice>
        ))}
      </div>

      <h3 className="mb-2 text-sm font-medium">Размер текста</h3>
      <div role="radiogroup" aria-label="Размер текста" className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TEXT_SIZES.map((s) => (
          <Choice key={s} checked={a.text === s} onSelect={() => setAppearance({ text: s })}>
            {TEXT_LABELS[s]}
          </Choice>
        ))}
      </div>
      <p className="mb-5 rounded-lg bg-surface-2 p-3" lang="en">
        Preview: <strong>Nice to meet you!</strong> — Приятно познакомиться!
      </p>

      <label className="mb-5 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-[var(--accent)]"
          checked={a.reduceMotion}
          onChange={(e) => setAppearance({ reduceMotion: e.target.checked })}
        />
        Отключить анимации
      </label>

      <Button variant="secondary" onClick={() => setAppearance(DEFAULT_APPEARANCE)}>
        Сбросить оформление
      </Button>
    </Card>
  );
}
