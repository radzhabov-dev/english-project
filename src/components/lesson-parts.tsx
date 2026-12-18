"use client";

import { useState } from "react";
import type { Exercise, Section } from "@/lib/schemas";
import { speak, stopSpeaking } from "@/lib/speech";
import { useHydrated, useProgress } from "@/store/progress";
import { ExerciseRunner } from "./exercise-runner";
import { Recorder } from "./recorder";
import { Badge, Button, Card, Progress } from "./ui";

export function LessonExercises({
  lessonId,
  section,
  exercises,
}: {
  lessonId: string;
  section: Section;
  exercises: Exercise[];
}) {
  const saveLesson = useProgress((s) => s.saveLesson);
  if (exercises.length === 0) return null;
  return (
    <ExerciseRunner
      exercises={exercises}
      sourceId={lessonId}
      onFinish={(score, total) => saveLesson(lessonId, { score, total, section })}
    />
  );
}

export function UnitTest({ testKey, exercises }: { testKey: string; exercises: Exercise[] }) {
  const saveTest = useProgress((s) => s.saveTest);
  return (
    <ExerciseRunner
      title="Тест юнита"
      exercises={exercises}
      sourceId={testKey}
      onFinish={(score, total) => saveTest(testKey, score, total)}
    />
  );
}

export function DialoguePlayer({ lines }: { lines: { speaker: string; text: string }[] }) {
  const [showText, setShowText] = useState(false);
  const [current, setCurrent] = useState<number | null>(null);
  const speakers = [...new Set(lines.map((l) => l.speaker))];

  async function play(rate: number) {
    stopSpeaking();
    for (let i = 0; i < lines.length; i++) {
      setCurrent(i);
      // Разные голоса для разных собеседников, если в системе их несколько.
      await speak(lines[i].text, { rate, voice: speakers.indexOf(lines[i].speaker) });
    }
    setCurrent(null);
  }

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Диалог</h2>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => play(0.95)}>
          <span aria-hidden>▶</span> Слушать
        </Button>
        <Button variant="secondary" onClick={() => play(0.7)}>
          <span aria-hidden>🐢</span> Медленнее
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            stopSpeaking();
            setCurrent(null);
          }}
        >
          Стоп
        </Button>
        <Button variant="ghost" aria-expanded={showText} onClick={() => setShowText((v) => !v)}>
          {showText ? "Скрыть текст" : "Показать текст"}
        </Button>
      </div>
      {showText && (
        <ol className="mt-4 space-y-2">
          {lines.map((l, i) => (
            <li key={i} className={`rounded-md px-2 py-1 ${current === i ? "bg-accent-soft" : ""}`}>
              <strong>{l.speaker}:</strong> {l.text}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export function TaskBlock({
  draftKey,
  kind,
  prompt,
  checklist,
  model,
  seconds,
}: {
  /** Ключ черновика: текст и отметки чек-листа сохраняются в прогрессе. */
  draftKey: string;
  kind: "writing" | "speaking";
  prompt: string;
  checklist: string[];
  model?: string;
  seconds?: number;
}) {
  const saved = useProgress((s) => s.drafts[draftKey]);
  const saveDraft = useProgress((s) => s.saveDraft);
  const clearDraft = useProgress((s) => s.clearDraft);
  const draft = saved?.kind === "task" ? saved : null;
  const text = draft?.text ?? "";
  const checks = checklist.map((_, i) => draft?.checks[i] ?? false);
  const update = (next: { text?: string; checks?: boolean[] }) => {
    const t = next.text ?? text;
    const c = next.checks ?? checks;
    if (!t && !c.some(Boolean)) clearDraft(draftKey);
    else saveDraft(draftKey, { kind: "task", text: t, checks: c });
  };
  const [showModel, setShowModel] = useState(false);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <Card>
      <h2 className="mb-1 font-semibold">{kind === "writing" ? "Задание: письмо" : "Задание: говорение"}</h2>
      <p className="mb-4">{prompt}</p>
      {kind === "writing" ? (
        <div className="mb-4">
          <label htmlFor="writing" className="mb-1 block text-sm text-muted">
            Ваш текст — сохраняется автоматически
          </label>
          <textarea
            id="writing"
            rows={6}
            value={text}
            onChange={(e) => update({ text: e.target.value })}
            className="w-full rounded-lg border border-line bg-bg p-3"
            lang="en"
          />
          <p className="text-sm text-muted" aria-live="polite">
            Слов: {words}
          </p>
        </div>
      ) : (
        <div className="mb-4">
          <Recorder seconds={seconds ?? 60} />
        </div>
      )}
      {checklist.length > 0 && (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-medium">Проверьте себя</legend>
          <div className="space-y-1">
            {checklist.map((c, i) => (
              <label key={i} className="flex min-h-9 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--accent)]"
                  checked={checks[i]}
                  onChange={(e) => update({ checks: checks.map((v, k) => (k === i ? e.target.checked : v)) })}
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {model && (
        <div>
          <Button variant="secondary" aria-expanded={showModel} onClick={() => setShowModel((v) => !v)}>
            {showModel ? "Скрыть образец" : "Показать образец"}
          </Button>
          {showModel && (
            <blockquote className="mt-3 rounded-lg bg-surface-2 p-3" lang="en">
              {model}
              <div className="mt-2">
                <button
                  type="button"
                  className="text-sm underline"
                  onClick={() => {
                    stopSpeaking();
                    void speak(model);
                  }}
                >
                  Прослушать образец
                </button>
              </div>
            </blockquote>
          )}
        </div>
      )}
    </Card>
  );
}

/** Статус уроков юнита и общий процент. */
export function UnitStatus({ lessonIds, testKey }: { lessonIds: string[]; testKey: string }) {
  const hydrated = useHydrated();
  const lessons = useProgress((s) => s.lessons);
  const test = useProgress((s) => s.tests[testKey]);
  if (!hydrated) return <Progress value={0} label="Прогресс юнита" />;
  const done = lessonIds.filter((id) => lessons[id]).length + (test ? 1 : 0);
  const pct = (done / (lessonIds.length + 1)) * 100;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm text-muted">
        <span>Прогресс юнита</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <Progress value={pct} label="Прогресс юнита" />
    </div>
  );
}

export function LessonBadge({ lessonId }: { lessonId: string }) {
  const hydrated = useHydrated();
  const r = useProgress((s) => s.lessons[lessonId] ?? s.tests[lessonId]);
  if (!hydrated || !r) return null;
  return <Badge tone="ok">{Math.round((r.score / r.total) * 100)}%</Badge>;
}

/** Отмечает урок без упражнений как пройденный. */
export function MarkDone({ lessonId, section }: { lessonId: string; section: Section }) {
  const saveLesson = useProgress((s) => s.saveLesson);
  const done = useProgress((s) => Boolean(s.lessons[lessonId]));
  return (
    <Button variant="secondary" disabled={done} onClick={() => saveLesson(lessonId, { score: 1, total: 1, section })}>
      {done ? "Урок пройден ✓" : "Отметить урок пройденным"}
    </Button>
  );
}
