"use client";

import { useSyncExternalStore } from "react";

export const THEMES = ["light", "dark", "system"] as const;
export const ACCENTS = ["blue", "violet", "green", "orange", "pink"] as const;
export const TEXT_SIZES = ["sm", "md", "lg", "xl"] as const;

export type ThemeMode = (typeof THEMES)[number];
export type Accent = (typeof ACCENTS)[number];
export type TextSize = (typeof TEXT_SIZES)[number];

export type Appearance = {
  theme: ThemeMode;
  accent: Accent;
  text: TextSize;
  reduceMotion: boolean;
};

export const DEFAULT_APPEARANCE: Appearance = { theme: "system", accent: "blue", text: "md", reduceMotion: false };
const KEY = "appearance";
const EVENT = "appearance-change";

function read(): Appearance {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Appearance>;
    return {
      theme: THEMES.includes(raw.theme as ThemeMode) ? (raw.theme as ThemeMode) : DEFAULT_APPEARANCE.theme,
      accent: ACCENTS.includes(raw.accent as Accent) ? (raw.accent as Accent) : DEFAULT_APPEARANCE.accent,
      text: TEXT_SIZES.includes(raw.text as TextSize) ? (raw.text as TextSize) : DEFAULT_APPEARANCE.text,
      reduceMotion: Boolean(raw.reduceMotion),
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

/** Применяет настройки к <html>. Та же логика продублирована в инлайн-скрипте layout.tsx. */
export function apply(a: Appearance) {
  const root = document.documentElement;
  const dark = a.theme === "dark" || (a.theme === "system" && media().matches);
  root.classList.toggle("dark", dark);
  root.dataset.accent = a.accent;
  root.dataset.text = a.text;
  root.dataset.motion = a.reduceMotion ? "reduce" : "auto";
}

let cache: Appearance | null = null;
let cacheKey = "";

function snapshot(): Appearance {
  const raw = localStorage.getItem(KEY) ?? "";
  if (!cache || raw !== cacheKey) {
    cache = read();
    cacheKey = raw;
  }
  return cache;
}

export function setAppearance(patch: Partial<Appearance>) {
  const next = { ...snapshot(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  // Плавная смена цветов только в момент переключения, чтобы не анимировать всё подряд.
  const root = document.documentElement;
  if (!next.reduceMotion) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 300);
  }
  apply(next);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onSystem = () => {
    if (snapshot().theme === "system") apply(snapshot());
    cb();
  };
  const onStorage = (e: StorageEvent) => {
    // Синхронизация между вкладками.
    if (e.key === KEY) {
      apply(snapshot());
      cb();
    }
  };
  const mq = media();
  mq.addEventListener("change", onSystem);
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    mq.removeEventListener("change", onSystem);
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULT_APPEARANCE);
}

/** Фактическая тема с учётом системной настройки. */
export function useIsDark() {
  return useSyncExternalStore(
    (cb) => {
      const obs = new MutationObserver(cb);
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => obs.disconnect();
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}
