"use client";

import { useEffect, useMemo, useState } from "react";
import type { VocabItem } from "@/lib/schemas";
import { isDue, newCard, review, today } from "@/lib/sm2";
import { useHydrated, useProgress } from "@/store/progress";
import { SpeakButton } from "./speak-button";
import { speak, stopSpeaking } from "@/lib/speech";
import { Badge, Button, Card } from "./ui";

const NEW_PER_SESSION = 10;
type Kind = "all" | "general" | "it";

const GRADES = [
  { q: 1, label: "Не вспомнил", tone: "border-bad text-bad" },
  { q: 3, label: "С трудом", tone: "border-line" },
  { q: 4, label: "Хорошо", tone: "border-line" },
  { q: 5, label: "Легко", tone: "border-ok text-ok" },
];

function days(n: number) {
  if (n <= 1) return "завтра";
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word = mod10 === 1 && mod100 !== 11 ? "день" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "дня" : "дней";
  return `через ${n} ${word}`;
}

export function Vocabulary({ items }: { items: VocabItem[] }) {
  const hydrated = useHydrated();
  const cards = useProgress((s) => s.cards);
  const gradeCard = useProgress((s) => s.gradeCard);
  const [kind, setKind] = useState<Kind>("all");
  const [mode, setMode] = useState<"review" | "list">("review");
  const [queue, setQueue] = useState<VocabItem[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const filtered = useMemo(() => items.filter((v) => kind === "all" || v.kind === kind), [items, kind]);
  // Дата читается только на клиенте после гидрации, иначе она «застынет» в пререндере.
  const now = hydrated ? today() : "";
  const dueOld = filtered.filter((v) => cards[v.word] && isDue(cards[v.word], now));
  const fresh = filtered.filter((v) => !cards[v.word]);
  const learned = filtered.filter((v) => cards[v.word]?.reps);

  function startSession() {
    setQueue([...dueOld, ...fresh.slice(0, NEW_PER_SESSION)]);
    setRevealed(false);
    setReviewed(0);
  }

  function grade(q: number) {
    if (!queue) return;
    const [current, ...rest] = queue;
    gradeCard(current.word, q);
    setReviewed((n) => n + 1);
    // Не вспомнили — карточка вернётся в конце этой же сессии.
    setQueue(q < 3 ? [...rest, current] : rest);
    setRevealed(false);
  }

  const filters = (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Фильтр слов">
      {(
        [
          ["all", "Все"],
          ["general", "Общие"],
          ["it", "IT"],
        ] as const
      ).map(([k, label]) => (
        <button
          key={k}
          type="button"
          aria-pressed={kind === k}
          onClick={() => {
            setKind(k);
            setQueue(null);
          }}
          className={`min-h-9 rounded-md border px-3 text-sm ${kind === k ? "border-accent bg-accent-soft" : "border-line"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {filters}
        <div className="flex gap-1 rounded-lg bg-surface-2 p-1" role="tablist" aria-label="Режим">
          {(
            [
              ["review", "Повторение"],
              ["list", "Все слова"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-9 rounded-md px-3 text-sm ${mode === m ? "bg-surface font-medium shadow-sm" : "text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "list" ? (
        <Card>
          <ul className="divide-y divide-line">
            {filtered.map((v) => {
              const c = cards[v.word];
              return (
                <li key={v.kind + v.word} className="flex items-center gap-3 py-2">
                  <SpeakButton text={v.word} />
                  <div className="min-w-0 flex-1">
                    <p>
                      <strong lang="en">{v.word}</strong> <span className="text-muted">{v.ipa}</span>
                    </p>
                    <p className="text-sm text-muted">{v.ru}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={v.kind === "it" ? "accent" : "default"}>
                      {v.kind === "it" ? "IT" : ""} {v.level}
                    </Badge>
                    {hydrated && c && <span className="text-xs text-muted">до {c.due.slice(5).split("-").reverse().join(".")}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : !hydrated ? (
        <Card aria-busy>Загружаем прогресс…</Card>
      ) : queue === null ? (
        <Card>
          <dl className="mb-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-surface-2 p-3">
              <dt className="text-sm text-muted">К повторению</dt>
              <dd className="text-2xl font-semibold">{dueOld.length}</dd>
            </div>
            <div className="rounded-lg bg-surface-2 p-3">
              <dt className="text-sm text-muted">Новых</dt>
              <dd className="text-2xl font-semibold">{Math.min(fresh.length, NEW_PER_SESSION)}</dd>
            </div>
            <div className="rounded-lg bg-surface-2 p-3">
              <dt className="text-sm text-muted">Выучено</dt>
              <dd className="text-2xl font-semibold">{learned.length}</dd>
            </div>
          </dl>
          {dueOld.length + fresh.length > 0 ? (
            <Button onClick={startSession}>Начать повторение</Button>
          ) : (
            <p>На сегодня всё повторено. Возвращайтесь завтра!</p>
          )}
          <p className="mt-3 text-sm text-muted">
            Клавиши: пробел — перевод, 1–4 — оценка, P — произношение. Интервальное повторение SM-2: чем легче вспомнили слово, тем позже оно вернётся. За сессию — не больше{" "}
            {NEW_PER_SESSION} новых слов.
          </p>
        </Card>
      ) : queue.length === 0 ? (
        <Card aria-live="polite">
          <h2 className="text-lg font-semibold">Сессия завершена</h2>
          <p className="mt-1 text-muted">Оценок за сессию: {reviewed}.</p>
          <Button variant="secondary" className="mt-4" onClick={() => setQueue(null)}>
            Готово
          </Button>
        </Card>
      ) : (
        <Flashcard
          key={queue[0].word + reviewed}
          item={queue[0]}
          left={queue.length}
          revealed={revealed}
          onReveal={() => setRevealed(true)}
          onGrade={grade}
          preview={(q) => days(review(cards[queue[0].word] ?? newCard(), q).interval)}
        />
      )}
    </div>
  );
}

function Flashcard({
  item,
  left,
  revealed,
  onReveal,
  onGrade,
  preview,
}: {
  item: VocabItem;
  left: number;
  revealed: boolean;
  onReveal: () => void;
  onGrade: (q: number) => void;
  preview: (q: number) => string;
}) {
  // Горячие клавиши: пробел — показать перевод, 1–4 — оценка, P — произношение.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (!revealed && (e.code === "Space" || e.key === "Enter")) {
        e.preventDefault();
        onReveal();
      } else if (revealed && /^[1-4]$/.test(e.key)) {
        onGrade(GRADES[Number(e.key) - 1].q);
      } else if (e.code === "KeyP") {
        stopSpeaking();
        void speak(item.word);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, onReveal, onGrade, item.word]);

  return (
    <Card>
      <p className="mb-4 text-sm text-muted">Осталось карточек: {left}</p>
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <p className="text-3xl font-semibold" lang="en">
          {item.word}
        </p>
        <p className="text-muted">{item.ipa}</p>
        <SpeakButton text={item.word} className="mt-2">
          Произношение
        </SpeakButton>
      </div>
      <div aria-live="polite">
        {revealed && (
          <div className="animate-pop mb-4 rounded-lg bg-surface-2 p-4 text-center">
            <p className="text-xl">{item.ru}</p>
            {item.example && (
              <p className="mt-2 text-muted" lang="en">
                {item.example}
              </p>
            )}
          </div>
        )}
      </div>
      {!revealed ? (
        <Button className="w-full" onClick={onReveal} autoFocus>
          Показать перевод
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Насколько легко вспомнили?">
          {GRADES.map((g, gi) => (
            <button
              key={g.q}
              type="button"
              onClick={() => onGrade(g.q)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-lg border bg-surface px-2 py-1 hover:bg-surface-2 ${g.tone}`}
            >
              <span className="font-medium">
                <kbd aria-hidden className="mr-1 hidden text-xs text-muted sm:inline">
                  {gi + 1}
                </kbd>
                {g.label}
              </span>
              <span className="text-xs text-muted">{preview(g.q)}</span>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
