import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { notFound } from "next/navigation";
import { getInterview } from "@/lib/content";
import { Breadcrumbs, ButtonLink, Card, PageTitle } from "@/components/ui";
import { SpeakButton } from "@/components/speak-button";
import { Recorder } from "@/components/recorder";
import { LinkedStories } from "@/components/star-builder";

export function generateStaticParams() {
  return getInterview().questions.map((q) => ({ id: q.id }));
}

function load(id: string) {
  const { questions } = getInterview();
  const index = questions.findIndex((q) => q.id === id);
  if (index === -1) notFound();
  return { q: questions[index], next: questions[(index + 1) % questions.length] };
}

export async function generateMetadata({ params }: PageProps<"/interview/practice/[id]">) {
  const { q } = load((await params).id);
  return { title: q.question };
}

// params читаем внутри Suspense: оболочка страницы общая для всех ссылок и навигация мгновенная.
export default function PracticePage({ params }: PageProps<"/interview/practice/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PracticePageContent params={params} />
    </Suspense>
  );
}

async function PracticePageContent({ params }: Pick<PageProps<"/interview/practice/[id]">, "params">) {
  const { q, next } = load((await params).id);
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ href: "/interview", label: "Интервью" }, { label: "Тренировка" }]} />
      <PageTitle kicker={q.star ? "Behavioral · STAR" : "Вопрос интервью"} title={q.question}>
        {q.ru}
      </PageTitle>

      <div className="flex flex-wrap gap-2" lang="en">
        <SpeakButton text={q.question} label="Прослушать вопрос, как его задаст интервьюер">
          Как прозвучит вопрос
        </SpeakButton>
      </div>

      <Card>
        <h2 className="mb-2 font-semibold">Ваш ответ</h2>
        <p className="mb-4 text-sm text-muted">
          Ответьте вслух, уложившись в таймер. Прослушайте запись: есть ли длинные паузы, «we» вместо «I», пропущенные
          артикли?
        </p>
        <Recorder seconds={q.seconds} />
      </Card>

      {q.tips.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">Как отвечать</h2>
          <ul className="list-disc space-y-1 pl-5">
            {q.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
      )}

      {q.starters.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">Опорные фразы</h2>
          <ul className="space-y-1" lang="en">
            {q.starters.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <SpeakButton text={s.replace(/…/g, "")} />
                <span className="pt-1.5">{s}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {q.star && <LinkedStories questionId={q.id} />}

      <div className="flex justify-end">
        <ButtonLink variant="secondary" href={`/interview/practice/${next.id}`}>
          Следующий вопрос →
        </ButtonLink>
      </div>
    </div>
  );
}
