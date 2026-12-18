"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Exercise } from "@/lib/schemas";
import { charDiff, checkAnswer, displayAnswer, exercisePrompt } from "@/lib/answers";
import { speak, stopSpeaking } from "@/lib/speech";
import { shuffle, shuffleOptions } from "@/lib/shuffle";
import { useHydrated, useProgress } from "@/store/progress";
import { Button, Progress } from "./ui";

type Props = {
  exercises: Exercise[];
  /** Для журнала ошибок: id урока или теста. */
  sourceId: string;
  title?: string;
  onFinish?: (score: number, total: number) => void;
};

export function ExerciseRunner({ exercises, sourceId, title = "Упражнения", onFinish }: Props) {
  const key = `run:${sourceId}`;
  const hydrated = useHydrated();
  const saved = useProgress((s) => s.drafts[key]);
  const saveDraft = useProgress((s) => s.saveDraft);
  const clearDraft = useProgress((s) => s.clearDraft);
  const addMistake = useProgress((s) => s.addMistake);
  const resolveMistake = useProgress((s) => s.resolveMistake);
  // Итог последнего прохождения в этой вкладке (черновик к этому моменту уже удалён).
  const [finished, setFinished] = useState<{ score: number; round: number } | null>(null);
  // Номер задания, с которого продолжили после перезагрузки: фиксируется один раз,
  // при первом рендере после чтения localStorage (null — ещё не прочитали, -1 — начали с нуля).
  const [resumedAt, setResumedAt] = useState<number | null>(null);

  // Черновик годится, только если число заданий не изменилось.
  const draft = saved?.kind === "runner" && saved.total === exercises.length ? saved : null;
  const index = draft?.index ?? 0;
  const results = draft?.results ?? [];
  const round = draft?.round ?? finished?.round ?? 0;

  if (hydrated && resumedAt === null) setResumedAt(draft && index > 0 ? index : -1);

  function save(next: { index: number; results: boolean[]; round: number }) {
    saveDraft(key, { kind: "runner", total: exercises.length, ...next });
  }

  function record(ok: boolean, ex: Exercise, given: string) {
    // По индексу, а не push: если страницу перезагрузили до «Дальше», ответ просто перезапишется.
    const r = [...results];
    r[index] = ok;
    save({ index, results: r, round });
    if (ok) resolveMistake(`${sourceId}:${ex.id}`);
    else
      addMistake({
        exerciseId: ex.id,
        lessonId: sourceId,
        prompt: exercisePrompt(ex),
        correct: displayAnswer(ex),
        given,
      });
  }

  function next() {
    const n = index + 1;
    if (n < exercises.length) return save({ index: n, results, round });
    const score = results.filter(Boolean).length;
    clearDraft(key);
    setFinished({ score, round });
    setResumedAt(-1);
    onFinish?.(score, exercises.length);
  }

  function restart() {
    setFinished(null);
    setResumedAt(-1);
    save({ index: 0, results: [], round: round + 1 });
  }

  if (!hydrated) {
    return (
      <section aria-busy className="rounded-xl border border-line bg-surface p-5 text-muted">
        Загружаем упражнения…
      </section>
    );
  }

  if (finished && !draft) {
    const score = finished.score;
    const pct = Math.round((score / exercises.length) * 100);
    return (
      <section aria-labelledby="ex-result" className="rounded-xl border border-line bg-surface p-5">
        <h2 id="ex-result" className="text-lg font-semibold">
          Результат: {score} из {exercises.length} ({pct}%)
        </h2>
        <p className="mt-1 text-muted">
          {pct >= 80
            ? "Отлично! Можно идти дальше."
            : "Ошибки сохранены в профиле — их можно повторить позже. Попробуйте пройти ещё раз."}
        </p>
        <Button variant="secondary" className="mt-4" onClick={restart}>
          Пройти заново
        </Button>
      </section>
    );
  }

  const ex = exercises[index];
  return (
    <section aria-labelledby="ex-title" className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="ex-title" className="font-semibold">
          {title}
        </h2>
        <span className="text-sm text-muted">
          {index + 1} / {exercises.length}
        </span>
      </div>
      <Progress value={(index / exercises.length) * 100} label="Прогресс упражнений" />
      {resumedAt !== null && resumedAt > 0 && (
        <p role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-accent-soft px-3 py-2 text-sm">
          <span>
            Продолжаем с задания {resumedAt + 1} · верно {results.filter(Boolean).length} из {results.length}
          </span>
          <button type="button" className="font-medium underline-offset-2 hover:underline" onClick={restart}>
            Начать заново
          </button>
        </p>
      )}
      <div className="mt-5">
        <ExerciseItem key={`${round}-${ex.id}`} autoFocus={index > 0} ex={ex} seed={`${sourceId}-${round}`} onChecked={record} onNext={next} />
      </div>
    </section>
  );
}

function ExerciseItem({
  autoFocus,
  ex,
  seed,
  onChecked,
  onNext,
}: {
  autoFocus: boolean;
  ex: Exercise;
  seed: string;
  onChecked: (ok: boolean, ex: Exercise, given: string) => void;
  onNext: () => void;
}) {
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const orderWords = useMemo(() => (ex.type === "order" ? shuffle(ex.words, seed + ex.id) : []), [ex, seed]);
  // Варианты ответа тоже перемешиваем, чтобы правильный не угадывался по позиции.
  const options = useMemo(
    () => (ex.type === "choice" || ex.type === "listen" ? shuffleOptions(ex.options, seed + ex.id) : []),
    [ex, seed],
  );
  const given = ex.type === "order" ? picked.map((i) => orderWords[i]).join(" ") : value;

  useEffect(() => {
    if (checked !== null) nextRef.current?.focus();
  }, [checked]);
  useEffect(() => () => stopSpeaking(), []);

  // Горячие клавиши: 1–9 выбирают вариант ответа.
  const checkRef = useRef<(answer?: string) => void>(() => {});
  useEffect(() => {
    if ((ex.type !== "choice" && ex.type !== "listen") || checked !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).tagName === "INPUT") return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) {
        setValue(options[n - 1]);
        checkRef.current(options[n - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ex, options, checked]);

  function check(answer = given) {
    if (checked !== null || !answer.trim()) return;
    const ok = checkAnswer(ex, answer);
    setChecked(ok);
    onChecked(ok, ex, answer);
  }

  useEffect(() => {
    checkRef.current = check;
  });

  const locked = checked !== null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (locked) onNext();
        else check();
      }}
    >
      {ex.type === "gap" && (
        <div>
          <label htmlFor={`gap-${ex.id}`} className="text-lg leading-loose">
            {ex.prompt.split("___").map((part, i, arr) => (
              <span key={i}>
                {part}
                {i < arr.length - 1 && (
                  <input
                    ref={inputRef}
                    id={`gap-${ex.id}`}
                    autoFocus={autoFocus}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={value}
                    disabled={locked}
                    onChange={(e) => setValue(e.target.value)}
                    className="mx-1 inline-block w-36 rounded-md border border-line bg-bg px-2 py-1 align-baseline"
                    aria-label="Ответ"
                  />
                )}
              </span>
            ))}
          </label>
          {ex.hint && <p className="mt-1 text-sm text-muted">Подсказка: {ex.hint}</p>}
        </div>
      )}

      {(ex.type === "choice" || ex.type === "listen") && (
        <fieldset>
          <legend className="mb-3 text-lg">
            {ex.type === "listen" && (
              <span className="mb-2 flex gap-2">
                <ListenControls text={ex.audio} />
              </span>
            )}
            {ex.prompt}
          </legend>
          <div className="grid gap-2">
            {options.map((opt, oi) => {
              const isAnswer = opt === ex.answer;
              const isPicked = opt === value;
              let tone = "border-line hover:bg-surface-2";
              if (locked && isAnswer) tone = "border-ok bg-ok-soft";
              else if (locked && isPicked) tone = "border-bad bg-bad-soft";
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={locked}
                  aria-pressed={isPicked}
                  onClick={() => {
                    setValue(opt);
                    check(opt);
                  }}
                  className={`flex min-h-11 items-center gap-3 rounded-lg border px-4 py-2 text-left ${tone}`}
                >
                  <kbd aria-hidden className="hidden rounded border border-line px-1.5 text-xs text-muted sm:inline">
                    {oi + 1}
                  </kbd>
                  {opt}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {ex.type === "order" && (
        <div>
          <p className="mb-3 text-lg">{ex.ru ?? "Составьте предложение из слов"}</p>
          <div
            className="mb-3 flex min-h-12 flex-wrap gap-2 rounded-lg border border-dashed border-line p-2"
            aria-label="Ваше предложение"
          >
            {picked.length === 0 && <span className="p-1 text-sm text-muted">Нажимайте на слова ниже</span>}
            {picked.map((wi, pos) => (
              <button
                key={pos}
                type="button"
                disabled={locked}
                onClick={() => setPicked((p) => p.filter((_, k) => k !== pos))}
                className="rounded-md bg-accent-soft px-3 py-1.5"
                aria-label={`Убрать «${orderWords[wi]}»`}
              >
                {orderWords[wi]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {orderWords.map((w, wi) => (
              <button
                key={wi}
                type="button"
                disabled={locked || picked.includes(wi)}
                onClick={() => setPicked((p) => [...p, wi])}
                className="rounded-md border border-line px-3 py-1.5 disabled:opacity-30"
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      )}

      {ex.type === "dictation" && (
        <div>
          <p className="mb-3 text-lg">Послушайте и напишите, что услышали.</p>
          <div className="mb-3 flex flex-wrap gap-2">
            <ListenControls text={ex.text} />
          </div>
          <label htmlFor={`dict-${ex.id}`} className="sr-only">
            Ваш текст
          </label>
          <input
            id={`dict-${ex.id}`}
            autoFocus={autoFocus}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            disabled={locked}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-md border border-line bg-bg px-3 py-2 text-lg"
          />
          {ex.hint && <p className="mt-1 text-sm text-muted">Подсказка: {ex.hint}</p>}
          {checked === false && <DiffView expected={ex.text} given={value} />}
        </div>
      )}

      <div aria-live="polite" className="mt-4">
        {checked === true && <p className="animate-pop rounded-lg bg-ok-soft p-3 text-ok">Верно!{ex.explain ? ` ${ex.explain}` : ""}</p>}
        {checked === false && (
          <div className="animate-shake rounded-lg bg-bad-soft p-3">
            <p className="text-bad">
              Неверно. Правильно: <strong>{displayAnswer(ex)}</strong>
            </p>
            {ex.explain && <p className="mt-1">{ex.explain}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        {!locked && ex.type !== "choice" && ex.type !== "listen" && (
          <Button type="submit" disabled={!given.trim()}>
            Проверить
          </Button>
        )}
        {locked && (
          <Button ref={nextRef} type="submit">
            Дальше →
          </Button>
        )}
      </div>
    </form>
  );
}

function ListenControls({ text }: { text: string }) {
  return (
    <>
      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          void speak(text);
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm hover:bg-surface-2"
      >
        <span aria-hidden>🔊</span> Слушать
      </button>
      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          void speak(text, { rate: 0.6 });
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm hover:bg-surface-2"
      >
        <span aria-hidden>🐢</span> Медленно
      </button>
    </>
  );
}

function DiffView({ expected, given }: { expected: string; given: string }) {
  const parts = charDiff(expected, given.trim());
  return (
    <div className="mt-3">
      <p className="mb-1 text-sm text-muted">
        Сравнение по буквам: <span className="text-ok underline decoration-2">пропущено</span>,{" "}
        <span className="text-bad line-through">лишнее</span>
      </p>
      <p className="rounded-md bg-surface-2 p-2 font-mono text-lg" aria-label={`Правильно: ${expected}`}>
        {parts.map((p, i) =>
          p.kind === "ok" ? (
            <span key={i}>{p.char}</span>
          ) : p.kind === "missing" ? (
            <span key={i} className="text-ok underline decoration-2">
              {p.char === " " ? "␣" : p.char}
            </span>
          ) : (
            <span key={i} className="text-bad line-through">
              {p.char === " " ? "␣" : p.char}
            </span>
          ),
        )}
      </p>
    </div>
  );
}
