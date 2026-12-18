"use client";

import { useSyncExternalStore } from "react";

/**
 * Озвучка через Web Speech API: голоса берутся из браузера и системы.
 * По умолчанию выбираем самый естественный голос (Google в Chrome, Natural в Edge,
 * улучшенные голоса Apple), пользователь может выбрать свой в профиле.
 */
export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

const VOICE_KEY = "english-voice";

// Имя голоса из списка: в начале строки, дальше пробел, скобка или конец.
// (\b в JS не видит границу у кириллицы, а macOS локализует имена под язык системы.)
const names = (list: string[]) => new RegExp(`^(${list.join("|")})(?=[\\s(]|$)`, "i");

// Шуточные и старые синтезаторы macOS — звучат хуже всего, не предлагаем их.
const NOVELTY = names([
  "Albert", "Bad News", "Bahh", "Bells", "Boing", "Bubbles", "Cellos", "Good News", "Jester", "Organ",
  "Superstar", "Trinoids", "Whisper", "Wobble", "Zarvox", "Junior", "Ralph", "Kathy", "Fred",
  "Grandma", "Grandpa", "Eddy", "Flo", "Reed", "Rocko", "Sandy", "Shelley",
  "Альберт", "Плохие новости", "Бах", "Колокольчик", "Прыг-скок", "Пузырьки", "Виолончель",
  "Хорошие новости", "Шутник", "Орган", "Суперзвезда", "Триноид", "Шепот", "Шёпот", "Воббл", "Зарвокс",
  "Джуниор", "Ральф", "Кэти", "Фред",
]);
// Нормальные голоса Apple (английские и русские названия).
const GOOD_APPLE = names([
  "Samantha", "Daniel", "Karen", "Moira", "Tessa", "Serena", "Alex", "Ava", "Evan", "Zoe", "Allison",
  "Susan", "Tom", "Nicky", "Aaron", "Kate", "Oliver", "Arthur", "Martha", "Rishi",
  "Саманта", "Дэниэл", "Карен", "Мойра", "Тесса", "Серена", "Алекс", "Эва", "Эван", "Зои", "Эллисон",
  "Сьюзан", "Том", "Ники", "Аарон", "Кейт", "Оливер", "Артур", "Марта", "Риши",
]);

function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (/google/i.test(v.name)) s += 100;
  if (/natural|online|neural/i.test(v.name)) s += 90;
  if (/premium|высокое качество|премиум/i.test(v.name)) s += 80;
  if (/enhanced|improved|улучшенн/i.test(v.name)) s += 70;
  if (GOOD_APPLE.test(v.name)) s += 40;
  if (/^en[-_]US$/i.test(v.lang)) s += 2; // при равенстве — американский (как в транскрипциях курса)
  if (/^en[-_](US|GB)$/i.test(v.lang)) s += 10;
  return s;
}

/** Английские голоса, от самого естественного к худшему. */
export function rankVoices(all: SpeechSynthesisVoice[]) {
  return all
    .filter((v) => /^en([-_]|$)/i.test(v.lang) && !NOVELTY.test(v.name))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

// ── Список голосов: появляется асинхронно, обновляется по voiceschanged ──
const EMPTY: SpeechSynthesisVoice[] = [];
let voicesCache: SpeechSynthesisVoice[] = EMPTY;

// Пересчитываем список и меняем ссылку только при реальных изменениях —
// useSyncExternalStore требует стабильный снимок.
function readVoices() {
  const next = rankVoices(window.speechSynthesis.getVoices());
  const same = next.length === voicesCache.length && next.every((v, i) => v.voiceURI === voicesCache[i].voiceURI);
  if (!same) voicesCache = next.length ? next : EMPTY;
  return voicesCache;
}

function subscribeVoices(cb: () => void) {
  if (!speechSupported()) return () => {};
  const on = () => {
    readVoices();
    cb();
  };
  window.speechSynthesis.addEventListener("voiceschanged", on);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", on);
}

export function useVoices() {
  return useSyncExternalStore(
    subscribeVoices,
    () => (speechSupported() ? readVoices() : EMPTY),
    () => EMPTY,
  );
}

// ── Выбранный голос (voiceURI) в localStorage ──
const listeners = new Set<() => void>();

export function getSavedVoice(): string {
  try {
    return localStorage.getItem(VOICE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setSavedVoice(uri: string) {
  try {
    if (uri) localStorage.setItem(VOICE_KEY, uri);
    else localStorage.removeItem(VOICE_KEY);
  } catch {}
  listeners.forEach((l) => l());
}

export function useSavedVoice() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === VOICE_KEY && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    getSavedVoice,
    () => "",
  );
}

/** Голос для реплики: 0 — основной (выбранный или лучший), 1, 2… — следующие по качеству, для диалогов. */
function pickVoice(index = 0, uri = getSavedVoice()): SpeechSynthesisVoice | undefined {
  const ranked = voicesCache.length ? voicesCache : readVoices();
  if (!ranked.length) return undefined;
  const main = ranked.find((v) => v.voiceURI === uri) ?? ranked[0];
  if (index === 0) return main;
  // Второй собеседник — другой голос с тем же акцентом, если есть.
  const rest = ranked.filter((v) => v !== main);
  const sameAccent = rest.filter((v) => v.lang === main.lang);
  const pool = sameAccent.length ? sameAccent : rest;
  return pool.length ? pool[(index - 1) % pool.length] : main;
}

export function speak(text: string, { rate = 0.9, voice = 0, voiceURI }: { rate?: number; voice?: number; voiceURI?: string } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!speechSupported()) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    const v = pickVoice(voice, voiceURI ?? getSavedVoice());
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
