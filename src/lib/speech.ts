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

function mainVoice(uri = getSavedVoice()): SpeechSynthesisVoice | undefined {
  const ranked = voicesCache.length ? voicesCache : readVoices();
  return ranked.find((v) => v.voiceURI === uri) ?? ranked[0];
}

// ── Голоса для диалогов: у каждого собеседника свой, без сильного акцента ──
type Gender = "f" | "m" | undefined;

const FEMALE_SPEAKERS = names([
  "Aisha", "Dina", "Elena", "Kamila", "Kate", "Lena", "Leyla", "Maria", "Mei", "Mila", "Nina", "Olga",
  "Sara", "Sofia", "Woman", "Zara", "Anna", "Emma", "Lisa", "Amy", "Jane", "Alice", "Mary",
]);
const MALE_SPEAKERS = names([
  "Amir", "Aziz", "Ben", "Dan", "Daniyar", "Firuz", "James", "Mark", "Max", "Omar", "Pavel", "Rustam",
  "Tom", "John", "Mike", "Alex", "David", "Man", "Dr Hughes",
]);
const FEMALE_VOICES = names([
  "Google US English", "Samantha", "Karen", "Moira", "Tessa", "Serena", "Ava", "Zoe", "Allison", "Susan",
  "Nicky", "Kate", "Martha", "Саманта", "Карен", "Мойра", "Тесса", "Серена", "Эва", "Зои", "Эллисон",
  "Сьюзан", "Ники", "Кейт", "Марта",
]);
const MALE_VOICES = names([
  "Daniel", "Alex", "Evan", "Tom", "Aaron", "Oliver", "Arthur", "Rishi", "Дэниэл", "Алекс", "Эван", "Том",
  "Аарон", "Оливер", "Артур", "Риши",
]);

function speakerGender(name: string): Gender {
  if (FEMALE_SPEAKERS.test(name)) return "f";
  if (MALE_SPEAKERS.test(name)) return "m";
  return undefined;
}

function voiceGender(v: SpeechSynthesisVoice): Gender {
  const n = v.name.replace(/^Microsoft\s+/i, "");
  if (/\bfemale\b/i.test(n) || /^(Aria|Jenny|Sonia|Libby|Michelle|Ana|Emma|Natasha|Clara|Ava|Maisie)\b/i.test(n)) return "f";
  if (/\bmale\b/i.test(n) || /^(Guy|Ryan|Davis|Christopher|Eric|Brian|Andrew|Roger|Steffan|Thomas|William|Liam)\b/i.test(n)) return "m";
  if (FEMALE_VOICES.test(v.name)) return "f";
  if (MALE_VOICES.test(v.name)) return "m";
  return undefined;
}

// В диалогах только нейтральные американский и британский акценты.
const CLEAN_ACCENT = /^en[-_](US|GB)$/i;

export type LineVoice = { voice?: SpeechSynthesisVoice; pitch: number };

/**
 * Голос каждому собеседнику: подходящий по полу, такого же качества, как основной,
 * с американским или британским произношением. Если хорошего второго голоса нет,
 * используем основной с другой высотой — это лучше, чем роботизированный голос.
 */
export function assignDialogueVoices(speakers: string[]): Record<string, LineVoice> {
  const main = mainVoice();
  const out: Record<string, LineVoice> = {};
  if (!main) {
    speakers.forEach((s, i) => (out[s] = { pitch: i % 2 ? 0.85 : 1.1 }));
    return out;
  }
  const floor = score(main) - 25;
  const good = (voicesCache.length ? voicesCache : readVoices()).filter(
    (v) => v === main || (CLEAN_ACCENT.test(v.lang) && score(v) >= floor),
  );
  const used = new Set<SpeechSynthesisVoice>();
  speakers.forEach((speaker, i) => {
    const g = speakerGender(speaker) ?? (i % 2 ? "m" : "f");
    const mainFits = !used.has(main) && (voiceGender(main) ?? g) === g;
    const pick = mainFits ? main : good.find((v) => !used.has(v) && voiceGender(v) === g);
    if (pick) {
      used.add(pick);
      out[speaker] = { voice: pick, pitch: 1 };
    } else {
      // Нет отдельного голоса — тот же основной, но ниже для мужчин и выше для женщин.
      out[speaker] = { voice: main, pitch: g === "m" ? 0.8 : 1.15 };
    }
  });
  return out;
}

// Chrome теряет onend, если объект реплики собран сборщиком мусора: держим ссылку.
let currentUtterance: SpeechSynthesisUtterance | null = null;

export function speak(
  text: string,
  { rate = 0.9, voiceURI, voice, pitch = 1 }: { rate?: number; voiceURI?: string; voice?: SpeechSynthesisVoice; pitch?: number } = {},
): Promise<void> {
  return new Promise((resolve) => {
    if (!speechSupported()) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate;
    u.pitch = pitch;
    const v = voice ?? mainVoice(voiceURI ?? getSavedVoice());
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    const done = () => {
      if (currentUtterance === u) currentUtterance = null;
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    currentUtterance = u;
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
