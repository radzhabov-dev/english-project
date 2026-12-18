"use client";

import Link from "next/link";
import { useState } from "react";
import type { InterviewQuestion } from "@/lib/schemas";
import { useHydrated, useProgress, type StarStory } from "@/store/progress";
import { Recorder } from "./recorder";
import { Badge, Button, Card } from "./ui";

const PARTS = [
  {
    key: "situation",
    title: "S — Situation",
    ru: "Контекст: проект, команда, сроки",
    grammar: "Past Simple / Past Continuous: «I was working on…», «We had two weeks…»",
    placeholder: "At my previous company, I was working on an e-commerce app. We had…",
  },
  {
    key: "task",
    title: "T — Task",
    ru: "Ваша задача или цель",
    grammar: "was supposed to / had to: «I had to…»",
    placeholder: "I had to reduce the page load time before the big sale…",
  },
  {
    key: "action",
    title: "A — Action",
    ru: "Что сделали именно вы",
    grammar: "Past Simple, активный залог, «I», а не «we»",
    placeholder: "First, I measured… Then I introduced… I also talked to…",
  },
  {
    key: "result",
    title: "R — Result",
    ru: "Результат с цифрой и вывод",
    grammar: "Цифра + Present Perfect: «Since then, I've always…»",
    placeholder: "The LCP went down from 4.1 to 2.3 seconds. Since then, I've always…",
  },
] as const;

type PartKey = (typeof PARTS)[number]["key"];

const empty = (): StarStory => ({
  id: crypto.randomUUID(),
  title: "",
  questionIds: [],
  situation: "",
  task: "",
  action: "",
  result: "",
  updatedAt: "",
});

/** Простые автоматические подсказки по тексту истории. */
function lint(story: StarStory): string[] {
  const notes: string[] = [];
  const action = story.action.toLowerCase();
  const we = (action.match(/\bwe\b/g) ?? []).length;
  const i = (action.match(/\bi\b/g) ?? []).length;
  if (we > i) notes.push("В Action «we» встречается чаще, чем «I». Интервьюеру важен ваш личный вклад.");
  if (story.result && !/\d/.test(story.result)) notes.push("В Result нет ни одной цифры. Добавьте измеримый результат: %, секунды, количество.");
  if (/\bi have \d+ years experience\b/i.test(Object.values(story).join(" ")))
    notes.push("«years experience» → «years of experience».");
  const words = PARTS.reduce((n, p) => n + (story[p.key].trim() ? story[p.key].trim().split(/\s+/).length : 0), 0);
  if (words > 350) notes.push(`В истории ${words} слов — это больше 2,5 минут речи. Сократите Situation и Task.`);
  return notes;
}

export function StarBuilder({ questions }: { questions: InterviewQuestion[] }) {
  const hydrated = useHydrated();
  const stories = useProgress((s) => s.stories);
  const saveStory = useProgress((s) => s.saveStory);
  const deleteStory = useProgress((s) => s.deleteStory);
  // Редактируемая история хранится в прогрессе: не теряется при перезагрузке.
  const savedDraft = useProgress((s) => s.drafts["star:edit"]);
  const saveDraft = useProgress((s) => s.saveDraft);
  const clearDraft = useProgress((s) => s.clearDraft);
  const draft = savedDraft?.kind === "story" ? savedDraft.story : null;
  const setDraft = (story: StarStory | null) =>
    story ? saveDraft("star:edit", { kind: "story", story }) : clearDraft("star:edit");
  const [rehearse, setRehearse] = useState<StarStory | null>(null);
  const starQuestions = questions.filter((q) => q.star);

  if (!hydrated) return <Card aria-busy>Загружаем истории…</Card>;

  if (rehearse) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Репетиция: {rehearse.title}</h2>
        <p className="mb-4 text-sm text-muted">Рассказывайте по опорным пунктам, не читая текст целиком.</p>
        <ol className="mb-4 space-y-2">
          {PARTS.map((p) => (
            <li key={p.key} className="rounded-lg bg-surface-2 p-3">
              <p className="text-sm font-semibold">{p.title}</p>
              <p className="line-clamp-2 text-muted" lang="en">
                {rehearse[p.key] || "—"}
              </p>
            </li>
          ))}
        </ol>
        <Recorder seconds={150} />
        <Button variant="secondary" className="mt-4" onClick={() => setRehearse(null)}>
          ← К списку историй
        </Button>
      </Card>
    );
  }

  if (draft) {
    const notes = lint(draft);
    const set = (k: PartKey | "title", v: string) => setDraft({ ...draft, [k]: v });
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          saveStory({ ...draft, title: draft.title.trim() || "Без названия" });
          setDraft(null);
        }}
      >
        <Card>
          <label htmlFor="story-title" className="mb-1 block font-medium">
            Название истории
          </label>
          <input
            id="story-title"
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Например: ускорил каталог в 2 раза"
            className="w-full rounded-lg border border-line bg-bg px-3 py-2"
          />
        </Card>
        {PARTS.map((p) => (
          <Card key={p.key}>
            <label htmlFor={`star-${p.key}`} className="block">
              <span className="font-semibold">{p.title}</span> <span className="text-muted">· {p.ru}</span>
            </label>
            <p id={`star-${p.key}-hint`} className="mb-2 text-sm text-muted">
              Грамматика: {p.grammar}
            </p>
            <textarea
              id={`star-${p.key}`}
              aria-describedby={`star-${p.key}-hint`}
              rows={4}
              lang="en"
              value={draft[p.key]}
              placeholder={p.placeholder}
              onChange={(e) => set(p.key, e.target.value)}
              className="w-full rounded-lg border border-line bg-bg p-3"
            />
          </Card>
        ))}
        <Card>
          <fieldset>
            <legend className="mb-2 font-medium">Под какие вопросы подходит</legend>
            <div className="space-y-1">
              {starQuestions.map((q) => (
                <label key={q.id} className="flex min-h-9 items-start gap-2" lang="en">
                  <input
                    type="checkbox"
                    className="mt-1 size-5 shrink-0 accent-[var(--accent)]"
                    checked={draft.questionIds.includes(q.id)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        questionIds: e.target.checked
                          ? [...draft.questionIds, q.id]
                          : draft.questionIds.filter((x) => x !== q.id),
                      })
                    }
                  />
                  {q.question}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        {notes.length > 0 && (
          <div role="status" className="rounded-xl bg-bad-soft p-4">
            <p className="mb-1 font-medium">Подсказки</p>
            <ul className="list-disc space-y-1 pl-5">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Сохранить</Button>
          <Button variant="secondary" onClick={() => setDraft(null)}>
            Отмена
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted">
          Историй: {stories.length} из 6–8 рекомендованных
        </p>
        <Button onClick={() => setDraft(empty())}>+ Новая история</Button>
      </div>
      {stories.length === 0 ? (
        <Card>
          <p>
            Пока нет историй. Начните с самой яркой: сложный проект, конфликт с дизайнером, ошибка в проде, быстрое
            изучение новой технологии.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-2">
          {stories.map((s) => (
            <li key={s.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{s.title}</h2>
                    <p className="text-sm text-muted">
                      Подходит к вопросам: {s.questionIds.length} · обновлено {s.updatedAt}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setRehearse(s)}>
                      Репетировать
                    </Button>
                    <Button variant="secondary" onClick={() => setDraft(s)}>
                      Изменить
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Удалить историю «${s.title}»?`)) deleteStory(s.id);
                      }}
                    >
                      Удалить
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** На странице вопроса: какие из ваших историй к нему подходят. */
export function LinkedStories({ questionId }: { questionId: string }) {
  const hydrated = useHydrated();
  const stories = useProgress((s) => s.stories);
  if (!hydrated) return null;
  const linked = stories.filter((s) => s.questionIds.includes(questionId));
  return (
    <Card>
      <h2 className="mb-2 font-semibold">Ваши STAR-истории для этого вопроса</h2>
      {linked.length === 0 ? (
        <p className="text-muted">
          Пока нет подходящих историй.{" "}
          <Link href="/interview/star" className="text-fg underline">
            Создать в конструкторе
          </Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {linked.map((s) => (
            <li key={s.id} className="rounded-lg bg-surface-2 p-3">
              <p className="mb-1 font-medium">
                {s.title} <Badge tone="accent">STAR</Badge>
              </p>
              <dl className="space-y-1 text-sm" lang="en">
                {PARTS.map((p) => (
                  <div key={p.key}>
                    <dt className="inline font-semibold">{p.title.charAt(0)}: </dt>
                    <dd className="inline">{s[p.key] || "—"}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
