import "server-only";
import { notFound } from "next/navigation";
import { getAvailableUnits, getUnit, isLevel } from "./content";
import type { Level } from "./schemas";

export function unitParams() {
  return getAvailableUnits().map((u) => ({ level: u.level.toLowerCase(), unit: String(u.unit) }));
}

export function sectionParams() {
  return getAvailableUnits().flatMap((u) =>
    u.lessons.map((l) => ({ level: u.level.toLowerCase(), unit: String(u.unit), section: l.section })),
  );
}

export function resolveUnit(levelRaw: string, unitRaw: string) {
  if (!isLevel(levelRaw) || !/^\d+$/.test(unitRaw)) notFound();
  const level = levelRaw.toUpperCase() as Level;
  const unit = getUnit(level, Number(unitRaw));
  if (!unit) notFound();
  return { level, unit, base: `/course/${level.toLowerCase()}/${unit.unit}` };
}
