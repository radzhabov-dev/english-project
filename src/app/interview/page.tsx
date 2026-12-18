import Link from "next/link";
import type { Metadata } from "next";
import { getInterview } from "@/lib/content";
import type { InterviewCategory } from "@/lib/schemas";
import { Badge, ButtonLink, Card, PageTitle } from "@/components/ui";
import { SpeakButton } from "@/components/speak-button";

export const metadata: Metadata = { title: "Интервью" };

const CATEGORIES: { id: InterviewCategory; title: string; note: string }[] = [
  { id: "intro", title: "Скрининг с рекрутером", note: "Мотивация, опыт, ожидания" },
  { id: "behavioral", title: "Behavioral", note: "Истории по STAR в прошедших временах" },
  { id: "technical", title: "Теория: объяснить своими словами", note: "Определение → пример → где применяется" },
  { id: "closing", title: "Финал интервью", note: "Вопросы интервьюеру" },
];

export default function InterviewPage() {
  const { questions, phrases, mistakes, pronunciation } = getInterview();
  return (
    <div className="space-y-8">
      <PageTitle kicker="Модуль после B1" title="Интервью на английском">
        Банк вопросов с таймером и записью ответа, конструктор STAR-историй, фразы на каждый случай.
      </PageTitle>

      <Card className="border-accent">
        <h2 className="font-semibold">Конструктор STAR</h2>
        <p className="mt-1 text-muted">
          Заготовьте 6–8 историй из своего опыта и подгоняйте их под разные вопросы. Не заучивайте наизусть — держите
          опорные пункты.
        </p>
        <ButtonLink href="/interview/star" className="mt-3">
          Открыть конструктор
        </ButtonLink>
      </Card>

      {CATEGORIES.map((cat) => (
        <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
          <h2 id={`cat-${cat.id}`} className="text-xl font-semibold">
            {cat.title}
          </h2>
          <p className="mb-3 text-sm text-muted">{cat.note}</p>
          <ul className="grid gap-2">
            {questions
              .filter((q) => q.category === cat.id)
              .map((q) => (
                <li key={q.id}>
                  <Link href={`/interview/practice/${q.id}`} className="block rounded-xl">
                    <Card className="transition-colors hover:border-accent">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium" lang="en">
                            {q.question}
                          </p>
                          <p className="text-sm text-muted">{q.ru}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {q.star && <Badge tone="accent">STAR</Badge>}
                          <span className="text-xs text-muted">
                            {Math.floor(q.seconds / 60)}:{String(q.seconds % 60).padStart(2, "0")}
                          </span>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="phrases">
        <h2 id="phrases" className="mb-3 text-xl font-semibold">
          Фразы на каждый случай
        </h2>
        <Card>
          <dl className="divide-y divide-line">
            {phrases.map((p) => (
              <div key={p.situation} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
                <dt className="text-sm font-medium text-muted">{p.situation}</dt>
                <dd className="space-y-1" lang="en">
                  {p.phrases.map((ph) => (
                    <p key={ph} className="flex items-start gap-2">
                      <SpeakButton text={ph.replace(/…/g, "")} />
                      <span className="pt-1.5">{ph}</span>
                    </p>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section aria-labelledby="mistakes">
        <h2 id="mistakes" className="mb-3 text-xl font-semibold">
          Типичные ошибки русскоязычных разработчиков
        </h2>
        <ul className="grid gap-2">
          {mistakes.map((m) => (
            <li key={m.wrong}>
              <Card>
                <p lang="en">
                  <span className="text-bad line-through">{m.wrong}</span> → <strong className="text-ok">{m.right}</strong>
                </p>
                <p className="mt-1 text-sm text-muted">{m.note}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pron">
        <h2 id="pron" className="mb-3 text-xl font-semibold">
          Термины с подвохом в произношении
        </h2>
        <Card>
          <ul className="grid gap-2 sm:grid-cols-2">
            {pronunciation.map((p) => (
              <li key={p.word} className="flex items-center gap-2">
                <SpeakButton text={p.say} label={`Прослушать: ${p.word}`} />
                <span>
                  <strong lang="en">{p.word}</strong>{" "}
                  <span className="text-muted">{p.ipa ?? `«${p.say}»`}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
