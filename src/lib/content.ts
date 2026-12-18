import "server-only";
import fs from "node:fs";
import path from "node:path";
import {
  CourseMapSchema,
  InterviewContentSchema,
  LEVELS,
  PlacementQuestionSchema,
  UnitSchema,
  VocabItemSchema,
  type Level,
  type Unit,
  type VocabItem,
} from "./schemas";
import { z } from "zod";

/**
 * Весь контент лежит в /content и валидируется Zod при сборке.
 * Новый юнит = новый файл content/{level}/unit-XX.json, без правок кода.
 */
const ROOT = path.join(process.cwd(), "content");

function readJson(rel: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}

function parse<T>(schema: z.ZodType<T>, data: unknown, file: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`Ошибка в content/${file}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function getCourseMap() {
  return parse(CourseMapSchema, readJson("course.json"), "course.json");
}

export function unitFile(level: Level, unit: number) {
  return `${level.toLowerCase()}/unit-${String(unit).padStart(2, "0")}.json`;
}

export function hasUnit(level: Level, unit: number) {
  return fs.existsSync(path.join(ROOT, unitFile(level, unit)));
}

export function getUnit(level: Level, unit: number): Unit | null {
  if (!hasUnit(level, unit)) return null;
  const file = unitFile(level, unit);
  const data = parse(UnitSchema, readJson(file), file);
  if (data.level !== level || data.unit !== unit) {
    throw new Error(`content/${file}: level/unit внутри файла не совпадают с именем файла`);
  }
  return data;
}

export function getAvailableUnits(): Unit[] {
  const units: Unit[] = [];
  for (const level of LEVELS) {
    const dir = path.join(ROOT, level.toLowerCase());
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      const m = name.match(/^unit-(\d{2})\.json$/);
      if (m) {
        const unit = getUnit(level, Number(m[1]));
        if (unit) units.push(unit);
      }
    }
  }
  return units;
}

export function getPlacementTest() {
  return parse(z.array(PlacementQuestionSchema), readJson("placement.json"), "placement.json");
}

export function getInterview() {
  return parse(InterviewContentSchema, readJson("interview/interview.json"), "interview/interview.json");
}

/** Словарь: лексика из всех юнитов + IT-термины модуля «Интервью». */
export function getAllVocab(): VocabItem[] {
  const general = getAvailableUnits().flatMap((u) => u.lessons.flatMap((l) => l.vocab));
  const it = parse(z.array(VocabItemSchema), readJson("interview/vocab.json"), "interview/vocab.json");
  const seen = new Set<string>();
  return [...general, ...it].filter((v) => {
    const key = `${v.kind}:${v.word.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function isLevel(value: string): value is Level {
  return (LEVELS as readonly string[]).includes(value.toUpperCase());
}
