"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import { newCard, review, today, type CardState } from "@/lib/sm2";
import type { Level, Section } from "@/lib/schemas";

export type LessonResult = { score: number; total: number; at: string; section: Section };
export type Mistake = {
  key: string; // lessonId:exerciseId
  lessonId: string;
  prompt: string;
  correct: string;
  given: string;
  at: string;
};
export type StarStory = {
  id: string;
  title: string;
  questionIds: string[];
  situation: string;
  task: string;
  action: string;
  result: string;
  updatedAt: string;
};

/** Незаконченные действия: с них продолжаем после перезагрузки или на другом устройстве. */
export type PlacementDraft = {
  kind: "placement";
  level: Level;
  batch: 1 | 2;
  qIndex: number;
  levelScore: number;
  answered: number;
  correct: number;
};
export type RunnerDraft = { kind: "runner"; index: number; results: boolean[]; round: number; total: number };
export type TaskDraft = { kind: "task"; text: string; checks: boolean[] };
export type StoryDraft = { kind: "story"; story: StarStory };
export type Draft = (PlacementDraft | RunnerDraft | TaskDraft | StoryDraft) & { at: string };
type DraftInput = PlacementDraft | RunnerDraft | TaskDraft | StoryDraft;

type State = {
  placement: { level: Level | "B2+"; score: number; total: number; at: string } | null;
  lessons: Record<string, LessonResult>;
  tests: Record<string, { score: number; total: number; at: string }>;
  mistakes: Mistake[];
  activeDays: string[];
  cards: Record<string, CardState>;
  stories: StarStory[];
  drafts: Record<string, Draft>;
};

export type ProgressData = State;

/** Только данные прогресса, без функций стора. */
export function pickProgress(s: State): ProgressData {
  return {
    placement: s.placement,
    lessons: s.lessons,
    tests: s.tests,
    mistakes: s.mistakes,
    activeDays: s.activeDays,
    cards: s.cards,
    stories: s.stories,
    drafts: s.drafts,
  };
}

type Actions = {
  touch: () => void;
  setPlacement: (p: NonNullable<State["placement"]>) => void;
  saveLesson: (id: string, r: Omit<LessonResult, "at">) => void;
  saveTest: (key: string, score: number, total: number) => void;
  addMistake: (m: Omit<Mistake, "at" | "key"> & { exerciseId: string }) => void;
  resolveMistake: (key: string) => void;
  gradeCard: (word: string, quality: number) => void;
  saveStory: (s: StarStory) => void;
  deleteStory: (id: string) => void;
  saveDraft: (key: string, d: DraftInput) => void;
  clearDraft: (key: string) => void;
  clearPlacement: () => void;
  reset: () => void;
};

const initial: State = {
  placement: null,
  lessons: {},
  tests: {},
  mistakes: [],
  activeDays: [],
  cards: {},
  stories: [],
  drafts: {},
};

export const useProgress = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      touch: () => {
        const d = today();
        if (!get().activeDays.includes(d)) set({ activeDays: [...get().activeDays, d].slice(-400) });
      },
      setPlacement: (placement) => {
        get().touch();
        set({ placement });
      },
      saveLesson: (id, r) => {
        get().touch();
        const prev = get().lessons[id];
        // Храним лучший результат.
        if (prev && prev.score / prev.total > r.score / r.total) return;
        set({ lessons: { ...get().lessons, [id]: { ...r, at: today() } } });
      },
      saveTest: (key, score, total) => {
        get().touch();
        const prev = get().tests[key];
        if (prev && prev.score / prev.total > score / total) return;
        set({ tests: { ...get().tests, [key]: { score, total, at: today() } } });
      },
      addMistake: ({ exerciseId, ...m }) => {
        const key = `${m.lessonId}:${exerciseId}`;
        const rest = get().mistakes.filter((x) => x.key !== key);
        set({ mistakes: [{ ...m, key, at: today() }, ...rest].slice(0, 200) });
      },
      resolveMistake: (key) => set({ mistakes: get().mistakes.filter((m) => m.key !== key) }),
      gradeCard: (word, quality) => {
        get().touch();
        const card = get().cards[word] ?? newCard();
        set({ cards: { ...get().cards, [word]: review(card, quality) } });
      },
      saveStory: (s) => {
        const others = get().stories.filter((x) => x.id !== s.id);
        set({ stories: [{ ...s, updatedAt: today() }, ...others] });
      },
      deleteStory: (id) => set({ stories: get().stories.filter((s) => s.id !== id) }),
      saveDraft: (key, d) => {
        get().touch();
        set({ drafts: { ...get().drafts, [key]: { ...d, at: new Date().toISOString() } as Draft } });
      },
      clearDraft: (key) => {
        if (!(key in get().drafts)) return;
        const { [key]: _removed, ...rest } = get().drafts;
        void _removed;
        set({ drafts: rest });
      },
      clearPlacement: () => {
        const { placement: _p, ...rest } = get().drafts;
        void _p;
        set({ placement: null, drafts: rest });
      },
      reset: () => set(initial),
    }),
    { name: "english-progress", version: 1, skipHydration: true },
  ),
);

/** true после чтения localStorage — до этого показываем нейтральное состояние, без мигания. */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useProgress.persist.onFinishHydration(cb),
    () => useProgress.persist.hasHydrated(),
    () => false,
  );
}

export function streak(days: string[], now = today()): number {
  const set = new Set(days);
  let count = 0;
  const [y, m, day] = now.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  // Серия не сгорает, пока не закончился сегодняшний день.
  if (!set.has(now)) d.setDate(d.getDate() - 1);
  while (set.has(today(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
