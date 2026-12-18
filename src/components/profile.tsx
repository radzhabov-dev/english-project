"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SECTIONS } from "@/lib/schemas";
import { SECTION_LABELS } from "@/lib/labels";
import { normalize } from "@/lib/answers";
import { today } from "@/lib/sm2";
import { streak, useHydrated, useProgress, type Draft, type Mistake } from "@/store/progress";
import { Button, ButtonLink, Card, Progress } from "./ui";

export function ProfileStats() {
  const hydrated = useHydrated();
  const s = useProgress();
  if (!hydrated) return <Card aria-busy>Загружаем прогресс…</Card>;

  const lessons = Object.values(s.lessons);
  const cardsLearned = Object.values(s.cards).filter((c) => c.reps > 0).length;
  const last28 = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return today(d);
  });
  const active = new Set(s.activeDays);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Серия дней", `${streak(s.activeDays)} 🔥`],
          ["Стартовый уровень", s.placement?.level ?? "—"],
          ["Уроков пройдено", lessons.length],
          ["Слов выучено", cardsLearned],
        ].map(([k, v]) => (
          <Card key={k} className="text-center">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-1 text-2xl font-semibold">{v}</dd>
          </Card>
        ))}
      </dl>

      <Card>
        <h2 className="mb-3 font-semibold">Активность за 4 недели</h2>
        <ol className="grid grid-cols-7 gap-1.5" aria-label="Календарь активности">
          {last28.map((d) => (
            <li
              key={d}
              title={d}
              aria-label={`${d.split("-").reverse().join(".")}: ${active.has(d) ? "были занятия" : "без занятий"}`}
              className={`aspect-square rounded-md ${active.has(d) ? "bg-accent" : "bg-surface-2"} ${
                d === today() ? "ring-2 ring-fg ring-offset-2 ring-offset-surface" : ""
              }`}
            />
          ))}
        </ol>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Средний результат по разделам</h2>
        <ul className="space-y-3">
          {SECTIONS.map((sec) => {
            const rs = lessons.filter((l) => l.section === sec);
            const avg = rs.length ? (rs.reduce((n, r) => n + r.score / r.total, 0) / rs.length) * 100 : 0;
            return (
              <li key={sec}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>
                    <span aria-hidden>{SECTION_LABELS[sec].icon} </span>
                    {SECTION_LABELS[sec].ru}
                  </span>
                  <span className="text-muted">{rs.length ? `${Math.round(avg)}% · уроков: ${rs.length}` : "нет данных"}</span>
                </div>
                <Progress value={avg} label={`${SECTION_LABELS[sec].ru}: средний результат`} />
              </li>
            );
          })}
        </ul>
      </Card>

      <Unfinished drafts={s.drafts} />
      <MistakesReview mistakes={s.mistakes} />
      <DataControls />
    </div>
  );
}

function MistakesReview({ mistakes }: { mistakes: Mistake[] }) {
  const resolve = useProgress((s) => s.resolveMistake);
  const [active, setActive] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);

  return (
    <Card>
      <h2 className="mb-1 font-semibold">Ошибки для повторения · {mistakes.length}</h2>
      <p className="mb-3 text-sm text-muted">Ответьте правильно — и ошибка уйдёт из списка.</p>
      {mistakes.length === 0 ? (
        <p>Ошибок нет. Отличная работа!</p>
      ) : (
        <ul className="divide-y divide-line">
          {mistakes.slice(0, 30).map((m) => (
            <li key={m.key} className="py-3">
              <p lang="en">{m.prompt}</p>
              <p className="text-sm text-muted">
                Ваш ответ: <span className="text-bad line-through">{m.given || "—"}</span>
              </p>
              {active === m.key ? (
                <form
                  className="mt-2 flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (normalize(value).replace(/[.!?]$/, "") === normalize(m.correct).replace(/[.!?]$/, "")) {
                      resolve(m.key);
                      setActive(null);
                    } else setWrong(true);
                  }}
                >
                  <label className="sr-only" htmlFor={`fix-${m.key}`}>
                    Правильный ответ
                  </label>
                  <input
                    id={`fix-${m.key}`}
                    autoFocus
                    autoComplete="off"
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      setWrong(false);
                    }}
                    className={`min-w-0 flex-1 rounded-lg border bg-bg px-3 py-2 ${wrong ? "animate-shake border-bad" : "border-line"}`}
                  />
                  <Button type="submit">Проверить</Button>
                  {wrong && (
                    <p role="alert" className="w-full text-sm text-bad">
                      Пока не так. Подсказка: {m.correct.slice(0, Math.ceil(m.correct.length / 3))}…
                    </p>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  className="mt-1 text-sm text-accent underline-offset-2 hover:underline"
                  onClick={() => {
                    setActive(m.key);
                    setValue("");
                    setWrong(false);
                  }}
                >
                  Исправить
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Экспорт и импорт прогресса: пока он живёт только в localStorage, это единственный бэкап. */
function DataControls() {
  const reset = useProgress((s) => s.reset);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  return (
    <Card>
      <h2 className="mb-1 font-semibold">Данные</h2>
      <p className="mb-3 text-sm text-muted">
        Резервная копия прогресса в файле — на случай, если работаете без аккаунта.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            const data = localStorage.getItem("english-progress") ?? "{}";
            const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `english-progress-${today()}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Скачать прогресс
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          Загрузить из файла
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const parsed = JSON.parse(await f.text());
              if (!parsed?.state) throw new Error();
              localStorage.setItem("english-progress", JSON.stringify(parsed));
              await useProgress.persist.rehydrate();
              setMsg("Прогресс загружен.");
            } catch {
              setMsg("Не удалось прочитать файл: это не файл прогресса.");
            }
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          onClick={() => {
            if (confirm("Удалить весь прогресс, карточки и STAR-истории? Это нельзя отменить.")) {
              reset();
              setMsg("Прогресс сброшен.");
            }
          }}
        >
          Сбросить прогресс
        </Button>
      </div>
      <p role="status" className="mt-2 text-sm">
        {msg}
      </p>
    </Card>
  );
}

/** Карточка «что делать дальше» для главной. */
export function NextStep({ firstLesson }: { firstLesson: string }) {
  const hydrated = useHydrated();
  const placement = useProgress((s) => s.placement);
  const lessons = useProgress((s) => s.lessons);
  const days = useProgress((s) => s.activeDays);
  const cards = useProgress((s) => s.cards);

  if (!hydrated) return <Card aria-busy className="h-36" />;
  const now = today();
  const dueWords = Object.values(cards).filter((c) => c.due <= now).length;

  if (!placement)
    return (
      <Card className="border-accent">
        <p className="text-sm text-accent">Шаг 1</p>
        <h2 className="text-xl font-semibold">Пройдите левел-тест</h2>
        <p className="mt-1 text-muted">10–20 минут — и вы узнаете, с какого уровня начинать.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ButtonLink href="/placement">Пройти тест</ButtonLink>
          <ButtonLink href={firstLesson} variant="secondary">
            Сразу к первому уроку
          </ButtonLink>
        </div>
      </Card>
    );

  return (
    <Card className="border-accent">
      <p className="text-sm text-accent">
        Ваш уровень: {placement.level} · серия {streak(days)} 🔥
      </p>
      <h2 className="text-xl font-semibold">Продолжим?</h2>
      <p className="mt-1 text-muted">
        Уроков пройдено: {Object.keys(lessons).length}. Слов к повторению: {dueWords}.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href={placement.level === "B2+" ? "/interview" : `/course/${placement.level.toLowerCase()}`}>
          К урокам
        </ButtonLink>
        {dueWords > 0 && (
          <ButtonLink href="/vocabulary" variant="secondary">
            Повторить слова
          </ButtonLink>
        )}
      </div>
    </Card>
  );
}

/** Ссылка и подпись для черновика по его ключу. */
function describeDraft(key: string, d: Draft): { href: string; label: string; detail: string } | null {
  const id = key.replace(/^(run|task):/, "");
  const m = id.match(/^([a-c][12])-u(\d{2})-(test|[a-z]+)/);
  const where = m
    ? m[3] === "test"
      ? { href: `/course/${m[1]}/${Number(m[2])}/test`, label: `${m[1].toUpperCase()} · юнит ${Number(m[2])} · тест` }
      : {
          href: `/course/${m[1]}/${Number(m[2])}/${m[3]}`,
          label: `${m[1].toUpperCase()} · юнит ${Number(m[2])} · ${SECTION_LABELS[m[3] as keyof typeof SECTION_LABELS]?.ru ?? m[3]}`,
        }
    : null;
  switch (d.kind) {
    case "placement":
      return { href: "/placement", label: "Левел-тест", detail: `отвечено на ${d.answered} вопр., уровень ${d.level}` };
    case "runner":
      return where && { ...where, detail: `задание ${d.index + 1} из ${d.total}` };
    case "task":
      return where && { ...where, detail: d.text ? `черновик текста: ${d.text.trim().split(/\s+/).length} сл.` : "чек-лист" };
    case "story":
      return { href: "/interview/star", label: "STAR-история", detail: d.story.title || "без названия" };
  }
}

function Unfinished({ drafts }: { drafts: Record<string, Draft> }) {
  const items = Object.entries(drafts)
    .sort(([, a], [, b]) => b.at.localeCompare(a.at))
    .map(([k, d]) => ({ key: k, ...describeDraft(k, d) }))
    .filter((x): x is { key: string; href: string; label: string; detail: string } => !!x.href);
  if (items.length === 0) return null;
  return (
    <Card>
      <h2 className="mb-1 font-semibold">Незаконченное · {items.length}</h2>
      <p className="mb-3 text-sm text-muted">Начатые тесты и задания сохранены — продолжите с того же места.</p>
      <ul className="divide-y divide-line">
        {items.slice(0, 10).map((it) => (
          <li key={it.key}>
            <Link href={it.href} className="flex items-center justify-between gap-3 py-2.5 hover:text-accent">
              <span className="min-w-0">
                <span className="block truncate font-medium">{it.label}</span>
                <span className="block truncate text-sm text-muted">{it.detail}</span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
