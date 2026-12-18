import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveUnit, sectionParams } from "@/lib/route-params";
import { SECTION_LABELS } from "@/lib/labels";
import { Breadcrumbs, ButtonLink, Card, PageTitle } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { SpeakButton } from "@/components/speak-button";
import { DialoguePlayer, LessonExercises, MarkDone, TaskBlock } from "@/components/lesson-parts";

export function generateStaticParams() {
  return sectionParams();
}

function load(p: { level: string; unit: string; section: string }) {
  const { level, unit, base } = resolveUnit(p.level, p.unit);
  const index = unit.lessons.findIndex((l) => l.section === p.section);
  if (index === -1) notFound();
  return { level, unit, base, lesson: unit.lessons[index], prev: unit.lessons[index - 1], next: unit.lessons[index + 1] };
}

export async function generateMetadata({ params }: PageProps<"/course/[level]/[unit]/[section]">) {
  const { lesson, unit } = load(await params);
  return { title: `${lesson.titleRu} · ${unit.level} юнит ${unit.unit}` };
}

// params читаем внутри Suspense: оболочка страницы общая для всех ссылок и навигация мгновенная.
export default function LessonPage({ params }: PageProps<"/course/[level]/[unit]/[section]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LessonPageContent params={params} />
    </Suspense>
  );
}

async function LessonPageContent({ params }: Pick<PageProps<"/course/[level]/[unit]/[section]">, "params">) {
  const { level, unit, base, lesson, prev, next } = load(await params);
  const label = SECTION_LABELS[lesson.section];

  return (
    <article className="space-y-5">
      <Breadcrumbs
        items={[
          { href: "/course", label: "Курс" },
          { href: `/course/${level.toLowerCase()}`, label: level },
          { href: base, label: `Юнит ${unit.unit}` },
          { label: label.ru },
        ]}
      />
      <PageTitle kicker={`${label.icon} ${label.ru} · ${unit.titleRu}`} title={lesson.titleRu}>
        <span lang="en">{lesson.title}</span>
      </PageTitle>

      <p className="rounded-lg bg-accent-soft px-4 py-3">
        <strong>Ситуация:</strong> {lesson.situation}
      </p>

      {lesson.explanation && (
        <Card>
          <Markdown source={lesson.explanation} />
        </Card>
      )}

      {lesson.minimalPairs && (
        <Card>
          <h2 className="mb-3 font-semibold">Пары-ловушки: послушайте разницу</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {lesson.minimalPairs.map((p) => (
              <li key={p.a + p.b} className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 p-2" lang="en">
                <SpeakButton text={p.a} rate={0.7}>
                  <span>
                    {p.a} <span className="text-muted">{p.ipaA}</span>
                  </span>
                </SpeakButton>
                <span aria-hidden className="text-muted">
                  vs
                </span>
                <SpeakButton text={p.b} rate={0.7}>
                  <span>
                    {p.b} <span className="text-muted">{p.ipaB}</span>
                  </span>
                </SpeakButton>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {lesson.examples.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Примеры</h2>
          <ul className="space-y-2" lang="en">
            {lesson.examples.map((e) => (
              <li key={e} className="flex items-start gap-2">
                <SpeakButton text={e} />
                <span className="pt-1.5">{e}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {lesson.text && (
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Текст</h2>
            <SpeakButton text={lesson.text} label="Прослушать текст целиком">
              Слушать текст
            </SpeakButton>
          </div>
          <div className="space-y-3 leading-relaxed" lang="en">
            {lesson.text.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </Card>
      )}

      {lesson.dialogue && <DialoguePlayer lines={lesson.dialogue} />}

      {lesson.vocab.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Слова урока · {lesson.vocab.length}</h2>
            <Link href="/vocabulary" className="text-sm underline">
              Повторять в словаре →
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {lesson.vocab.map((v) => (
              <li key={v.word} className="flex items-center gap-3 py-2">
                <SpeakButton text={v.word} />
                <div className="min-w-0 flex-1">
                  <p>
                    <strong lang="en">{v.word}</strong> <span className="text-muted">{v.ipa}</span>
                  </p>
                  <p className="text-sm text-muted">{v.ru}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {lesson.task && (lesson.section === "writing" || lesson.section === "speaking") && (
        <TaskBlock
          draftKey={`task:${lesson.id}`}
          kind={lesson.section}
          prompt={lesson.task.prompt}
          checklist={lesson.task.checklist}
          model={lesson.task.model}
          seconds={lesson.task.seconds}
        />
      )}

      {lesson.exercises.length > 0 ? (
        <LessonExercises lessonId={lesson.id} section={lesson.section} exercises={lesson.exercises} />
      ) : (
        <MarkDone lessonId={lesson.id} section={lesson.section} />
      )}

      <nav aria-label="Уроки юнита" className="flex flex-wrap justify-between gap-2 pt-2">
        {prev ? (
          <ButtonLink variant="secondary" href={`${base}/${prev.section}`}>
            ← {SECTION_LABELS[prev.section].ru}
          </ButtonLink>
        ) : (
          <span />
        )}
        <ButtonLink variant="secondary" href={next ? `${base}/${next.section}` : `${base}/test`}>
          {next ? SECTION_LABELS[next.section].ru : "Тест юнита"} →
        </ButtonLink>
      </nav>
    </article>
  );
}
