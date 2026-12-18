import type { Exercise } from "./schemas";

/** Приводит ответ к сравнимому виду: регистр, апострофы, пробелы, финальная пунктуация. */
export function normalize(s: string, { keepCase = false } = {}) {
  let out = s
    .replace(/[’‘`]/g, "'")
    .replace(/[“”„«»]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/\s+([?.!,])/g, "$1")
    .trim();
  if (!keepCase) out = out.toLowerCase();
  return out;
}

const stripEndPunct = (s: string) => s.replace(/[.!?]+$/, "").trim();

export function correctAnswers(ex: Exercise): string[] {
  switch (ex.type) {
    case "gap":
      return Array.isArray(ex.answer) ? ex.answer : [ex.answer];
    case "dictation":
      return [ex.text];
    default:
      return [ex.answer];
  }
}

export function displayAnswer(ex: Exercise) {
  return normalize(correctAnswers(ex)[0], { keepCase: true });
}

export function checkAnswer(ex: Exercise, given: string): boolean {
  if (ex.type === "dictation") {
    // В диктанте регистр важен: урок про заглавные буквы. Точку в конце прощаем.
    return stripEndPunct(normalize(given, { keepCase: true })) === stripEndPunct(normalize(ex.text, { keepCase: true }));
  }
  const g = stripEndPunct(normalize(given));
  return correctAnswers(ex).some((a) => stripEndPunct(normalize(a)) === g);
}

export type DiffPart = { char: string; kind: "ok" | "missing" | "extra" };

/** Побуквенный diff (LCS) для диктанта: что пропущено и что лишнее. */
export function charDiff(expected: string, given: string): DiffPart[] {
  const a = [...expected];
  const b = [...given];
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ char: a[i], kind: "ok" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ char: a[i++], kind: "missing" });
    } else {
      out.push({ char: b[j++], kind: "extra" });
    }
  }
  while (i < a.length) out.push({ char: a[i++], kind: "missing" });
  while (j < b.length) out.push({ char: b[j++], kind: "extra" });
  return out;
}

export function exercisePrompt(ex: Exercise): string {
  switch (ex.type) {
    case "order":
      return ex.ru ? `Порядок слов: ${ex.ru}` : "Составьте предложение";
    case "dictation":
      return "Диктант";
    default:
      return ex.prompt;
  }
}
