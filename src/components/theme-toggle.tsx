"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ACCENTS, setAppearance, useAppearance, useIsDark, type ThemeMode } from "@/lib/appearance";

export const THEME_OPTIONS: { id: ThemeMode; label: string; icon: string }[] = [
  { id: "light", label: "Светлая", icon: "☀︎" },
  { id: "dark", label: "Тёмная", icon: "☾" },
  { id: "system", label: "Как в системе", icon: "◐" },
];

export const ACCENT_LABELS: Record<(typeof ACCENTS)[number], string> = {
  blue: "Синий",
  violet: "Фиолетовый",
  green: "Зелёный",
  orange: "Оранжевый",
  pink: "Розовый",
};

/** Цвет образца в палитре — берём реальное значение акцента для текущей темы. */
export const SWATCH: Record<(typeof ACCENTS)[number], [string, string]> = {
  blue: ["#2f5bd3", "#8aa8ff"],
  violet: ["#6b3fd4", "#b9a2ff"],
  green: ["#1d7348", "#74d6a4"],
  orange: ["#a8490c", "#ffb27a"],
  pink: ["#b0305f", "#ff9cc3"],
};

/** Кнопка в шапке: быстрый выбор темы и акцента. Горячая клавиша — Alt+T. */
export function ThemeToggle() {
  const a = useAppearance();
  const dark = useIsDark();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      // Alt+T — переключить светлую/тёмную, не открывая меню.
      if (e.altKey && e.code === "KeyT") {
        e.preventDefault();
        const isDark = document.documentElement.classList.contains("dark");
        setAppearance({ theme: isDark ? "light" : "dark" });
      }
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onClick);
    };
  }, []);

  const current = THEME_OPTIONS.find((t) => t.id === a.theme)!;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Оформление: ${current.label}${a.theme === "system" ? (dark ? ", сейчас тёмная" : ", сейчас светлая") : ""}`}
        title="Оформление (Alt+T — быстро сменить тему)"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-line text-muted hover:text-fg"
      >
        <span aria-hidden>{a.theme === "system" ? "◐" : dark ? "☾" : "☀︎"}</span>
      </button>
      {open && (
        <div
          id={panelId}
          className="animate-pop absolute right-0 top-12 z-50 w-64 rounded-xl border border-line bg-surface p-3 shadow-lg"
        >
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Тема</p>
          <div role="radiogroup" aria-label="Тема" className="grid grid-cols-3 gap-1">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={a.theme === t.id}
                onClick={() => setAppearance({ theme: t.id })}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs ${
                  a.theme === t.id ? "border-accent bg-accent-soft text-fg" : "border-line text-muted hover:text-fg"
                }`}
              >
                <span aria-hidden className="text-base">
                  {t.icon}
                </span>
                {t.label}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-3 text-xs font-medium uppercase tracking-wide text-muted">Акцент</p>
          <div role="radiogroup" aria-label="Акцентный цвет" className="flex gap-2">
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={a.accent === c}
                aria-label={ACCENT_LABELS[c]}
                title={ACCENT_LABELS[c]}
                onClick={() => setAppearance({ accent: c })}
                className={`size-8 rounded-full border-2 ${a.accent === c ? "border-fg" : "border-transparent"}`}
                style={{ background: SWATCH[c][dark ? 1 : 0] }}
              />
            ))}
          </div>
          <Link
            href="/profile#appearance"
            onClick={() => setOpen(false)}
            className="mt-3 block text-sm text-muted underline-offset-2 hover:text-fg hover:underline"
          >
            Все настройки оформления →
          </Link>
        </div>
      )}
    </div>
  );
}
