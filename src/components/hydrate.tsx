"use client";

import { useEffect } from "react";
import { useProgress } from "@/store/progress";

/** Читает прогресс из localStorage после монтирования (persist со skipHydration). */
export function Hydrate() {
  useEffect(() => {
    void useProgress.persist.rehydrate();
  }, []);
  return null;
}
