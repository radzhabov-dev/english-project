"use client";

import { useState } from "react";
import { LEVELS, type Level, type PlacementQuestion } from "@/lib/schemas";
import { shuffleOptions } from "@/lib/shuffle";
import { useHydrated, useProgress, type PlacementDraft } from "@/store/progress";
import { Button, ButtonLink, Card, Progress } from "./ui";

/**
 * Адаптивный тест: по 5 вопросов на уровень, начиная с A1.
 * 4–5 верных → уровень сдан, следующий; 0–2 → стоп;
 * ровно 3 → ещё 5 вопросов того же уровня, нужно 7 из 10.
 * Результат — первый несданный уровень: с него и стоит начинать.
 */
const KEY = "placement";
const FRESH: Omit<PlacementDraft, "kind"> = { level: "A1", batch: 1, qIndex: 0, levelScore: 0, answered: 0, correct: 0 };

export function PlacementTest({ questions }: { questions: PlacementQuestion[] }) {
  const hydrated = useHydrated();
  const placement = useProgress((s) => s.placement);
  const setPlacement = useProgress((s) => s.setPlacement);
  const clearPlacement = useProgress((s) => s.clearPlacement);
  const saved = useProgress((s) => s.drafts[KEY]);
  const saveDraft = useProgress((s) => s.saveDraft);
  const clearDraft = useProgress((s) => s.clearDraft);
  // Показ результата сразу после прохождения; при повторном заходе — экран старта с прошлым результатом.
  const [justFinished, setJustFinished] = useState(false);

  // Незаконченный тест хранится в прогрессе: переживает перезагрузку и синхронизируется с аккаунтом.
  const draft = saved?.kind === "placement" ? saved : null;
  const cur = draft ?? FRESH;
  const batch = questions.filter((q) => q.level === cur.level && q.batch === cur.batch);
  const q = batch[cur.qIndex];

  const save = (next: Omit<PlacementDraft, "kind">) => saveDraft(KEY, { kind: "placement", ...next });
  const restart = () => save(FRESH);

  function finish(level: Level | "B2+", total: number, right: number) {
    clearDraft(KEY);
    setPlacement({ level, score: right, total, at: new Date().toISOString().slice(0, 10) });
    setJustFinished(true);
  }

  function answer(option: string) {
    const ok = option === q.answer;
    const score = cur.levelScore + (ok ? 1 : 0);
    const answered = cur.answered + 1;
    const correct = cur.correct + (ok ? 1 : 0);
    const base = { ...cur, answered, correct };

    if (cur.qIndex + 1 < batch.length) return save({ ...base, levelScore: score, qIndex: cur.qIndex + 1 });

    // Партия закончилась — решаем, что дальше.
    const passed = cur.batch === 1 ? score >= 4 : score >= 7;
    const unsure = cur.batch === 1 && score === 3;
    if (unsure) return save({ ...base, batch: 2, levelScore: score, qIndex: 0 });
    if (passed) {
      const nextLevel = LEVELS[LEVELS.indexOf(cur.level) + 1];
      if (!nextLevel) return finish("B2+", answered, correct);
      return save({ ...base, level: nextLevel, batch: 1, levelScore: 0, qIndex: 0 });
    }
    finish(cur.level, answered, correct);
  }

  if (!hydrated) return <Card aria-busy>Загружаем тест…</Card>;

  if (justFinished && placement) {
    return (
      <PlacementResult
        placement={placement}
        onRestart={() => {
          setJustFinished(false);
          restart();
        }}
      />
    );
  }

  // Черновик устарел (поменялись вопросы) — начинаем заново.
  if (draft && !q) {
    return (
      <Card>
        <p className="mb-3">Вопросы теста обновились, поэтому начнём заново.</p>
        <Button onClick={restart}>Начать тест</Button>
      </Card>
    );
  }

  if (!draft) {
    return (
      <div className="space-y-4">
        {placement && (
          <Card>
            <p className="text-sm text-muted">Ваш прошлый результат · {placement.at.split("-").reverse().join(".")}</p>
            <p className="mt-1 text-xl font-semibold">
              {placement.level === "B2+" ? "Все уровни до B2 пройдены" : `Стартовый уровень ${placement.level}`}
            </p>
            <p className="text-sm text-muted">
              Верных ответов: {placement.score} из {placement.total}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={restart}>Пройти заново</Button>
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirm("Сбросить результат левел-теста? Стартовый уровень в профиле очистится.")) clearPlacement();
                }}
              >
                Сбросить результат
              </Button>
            </div>
          </Card>
        )}
        {!placement && <StartCard onStart={restart} />}
      </div>
    );
  }

  const levelPos = LEVELS.indexOf(cur.level);
  return (
    <Card>
      <div className="mb-2 flex justify-between text-sm text-muted">
        <span>
          Уровень вопросов: {cur.level}
          {cur.batch === 2 && " · уточняющие"}
        </span>
        <span>Вопрос {cur.answered + 1}</span>
      </div>
      <Progress value={((levelPos + cur.qIndex / batch.length) / LEVELS.length) * 100} label="Прогресс теста" />
      <fieldset className="mt-5" key={q.id}>
        <legend className="mb-4 text-lg" lang="en">
          {q.prompt}
        </legend>
        <div className="grid gap-2">
          {shuffleOptions(q.options, q.id).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => answer(o)}
              className="min-h-11 rounded-lg border border-line px-4 py-2 text-left hover:bg-surface-2"
              lang="en"
            >
              {o}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm text-muted">
        <span>Ответы сохраняются — можно закрыть страницу и продолжить позже.</span>
        <button
          type="button"
          className="rounded-md px-2 py-1 underline-offset-2 hover:text-fg hover:underline"
          onClick={() => {
            if (cur.answered === 0 || confirm("Начать тест заново? Текущие ответы не сохранятся.")) restart();
          }}
        >
          Начать заново
        </button>
      </div>
    </Card>
  );
}

function StartCard({ onStart }: { onStart: () => void }) {
  return (
    <Card>
      <ul className="mb-4 list-disc space-y-1 pl-5">
        <li>До 40 вопросов, обычно 10–20 минут.</li>
        <li>Сложность подстраивается: чем лучше отвечаете, тем сложнее вопросы.</li>
        <li>Не угадывайте: лучше честно ошибиться, тогда стартовый уровень будет точнее.</li>
        <li>Прогресс сохраняется: можно прерваться и продолжить с того же вопроса.</li>
      </ul>
      <p className="mb-4 text-muted">
        Совет из плана: перед тестом запишите на диктофон минуту рассказа о себе — это ваша точка отсчёта.
      </p>
      <Button onClick={onStart}>Начать тест</Button>
    </Card>
  );
}

function PlacementResult({
  placement,
  onRestart,
}: {
  placement: { level: Level | "B2+"; score: number; total: number };
  onRestart: () => void;
}) {
  const result = placement.level;
  const correct = placement.score;
  const answered = placement.total;
  const start = result === "B2+" ? null : result;
  return (
    <Card aria-live="polite">
      <p className="text-sm text-muted">
        Верных ответов: {correct} из {answered}
      </p>
      <h2 className="mt-1 text-2xl font-semibold">
        {start ? `Рекомендуем начать с уровня ${start}` : "Вы уверенно прошли все уровни до B2"}
      </h2>
      <p className="mt-2">
        {start
          ? start === "A1"
            ? "Начните с первого юнита: даже знакомые темы стоит пройти быстро, чтобы закрыть пробелы."
            : `Уровни ниже ${start} пройдены. Можно сразу идти в ${start}, а знакомые юниты проходить через тест юнита.`
          : "Переходите к модулю «Интервью» и разговорной практике."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href={start ? `/course/${start.toLowerCase()}` : "/interview"}>
          {start ? `Открыть ${start}` : "Открыть «Интервью»"}
        </ButtonLink>
        <Button variant="secondary" onClick={onRestart}>
          Пройти заново
        </Button>
      </div>
    </Card>
  );
}
