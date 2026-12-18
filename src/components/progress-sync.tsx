"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { mergeProgress } from "@/lib/merge-progress";
import { pickProgress, useProgress, type ProgressData } from "@/store/progress";

/** Чей прогресс сейчас лежит в localStorage: нужно, чтобы не смешать данные разных аккаунтов. */
const OWNER_KEY = "english-progress-owner";
const DEBOUNCE_MS = 1500;

type SyncStatus = { state: "off" | "syncing" | "synced" | "error"; at: string | null };
export const useSyncStatus = create<SyncStatus>(() => ({ state: "off", at: null }));

function hydrated() {
  if (useProgress.persist.hasHydrated()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const off = useProgress.persist.onFinishHydration(() => {
      off();
      resolve();
    });
  });
}

export async function push(data: ProgressData, keepalive = false) {
  useSyncStatus.setState({ state: "syncing" });
  try {
    const res = await fetch("/api/progress", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      keepalive,
    });
    if (!res.ok) throw new Error(String(res.status));
    const { updatedAt } = (await res.json()) as { updatedAt: string };
    useSyncStatus.setState({ state: "synced", at: updatedAt });
  } catch {
    useSyncStatus.setState({ state: "error" });
  }
}

/**
 * Синхронизация прогресса с аккаунтом:
 * 1) при входе — объединяет прогресс браузера и сервера (гостевой прогресс переносится в аккаунт);
 * 2) дальше — отправляет изменения на сервер с задержкой 1,5 с и при закрытии вкладки;
 * 3) при выходе — очищает локальную копию, чтобы следующий человек на этом устройстве её не видел.
 */
export function ProgressSync({ userId }: { userId: string | null }) {
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dirty = false;
    let unsubscribe = () => {};

    const flush = (keepalive = false) => {
      clearTimeout(timer);
      if (!dirty) return;
      dirty = false;
      void push(pickProgress(useProgress.getState()), keepalive);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush(true);
    };

    (async () => {
      await hydrated();
      if (cancelled) return;
      const owner = localStorage.getItem(OWNER_KEY);

      if (!userId) {
        useSyncStatus.setState({ state: "off", at: null });
        if (owner) {
          useProgress.getState().reset();
          localStorage.removeItem(OWNER_KEY);
        }
        return;
      }

      // В браузере данные другого аккаунта — не переносим их.
      if (owner && owner !== userId) useProgress.getState().reset();

      useSyncStatus.setState({ state: "syncing" });
      let server: ProgressData | null = null;
      try {
        const res = await fetch("/api/progress", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        server = ((await res.json()) as { data: ProgressData | null }).data;
      } catch {
        useSyncStatus.setState({ state: "error" });
        return;
      }
      if (cancelled) return;

      const local = pickProgress(useProgress.getState());
      const merged = server ? mergeProgress(server, local) : local;
      useProgress.setState(merged);
      localStorage.setItem(OWNER_KEY, userId);
      await push(merged);
      if (cancelled) return;

      unsubscribe = useProgress.subscribe(() => {
        dirty = true;
        clearTimeout(timer);
        timer = setTimeout(flush, DEBOUNCE_MS);
      });
      document.addEventListener("visibilitychange", onHide);
    })();

    return () => {
      cancelled = true;
      flush();
      unsubscribe();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [userId]);

  return null;
}
