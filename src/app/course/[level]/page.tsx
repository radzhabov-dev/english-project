import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourseMap, getUnit, isLevel } from "@/lib/content";
import { Badge, Breadcrumbs, Card, PageTitle } from "@/components/ui";
import { UnitStatus } from "@/components/lesson-parts";
import { testKey } from "@/lib/labels";

export function generateStaticParams() {
  return getCourseMap().levels.map((l) => ({ level: l.level.toLowerCase() }));
}

export async function generateMetadata({ params }: PageProps<"/course/[level]">) {
  const { level } = await params;
  return { title: `Уровень ${level.toUpperCase()}` };
}

// params читаем внутри Suspense: оболочка страницы общая для всех ссылок и навигация мгновенная.
export default function LevelPage({ params }: PageProps<"/course/[level]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LevelPageContent params={params} />
    </Suspense>
  );
}

async function LevelPageContent({ params }: Pick<PageProps<"/course/[level]">, "params">) {
  const { level: raw } = await params;
  if (!isLevel(raw)) notFound();
  const levelId = raw.toUpperCase();
  const level = getCourseMap().levels.find((l) => l.level === levelId);
  if (!level) notFound();

  return (
    <>
      <Breadcrumbs items={[{ href: "/course", label: "Курс" }, { label: level.level }]} />
      <PageTitle kicker={`${level.level} · ${level.duration}`} title={level.title}>
        <strong className="text-fg">Итог уровня:</strong> {level.outcome}
      </PageTitle>
      <ol className="grid gap-3">
        {level.units.map((u) => {
          const unit = getUnit(level.level, u.unit);
          const ready = Boolean(unit);
          const body = (
            <Card className={ready ? "transition-colors hover:border-accent" : "border-dashed"}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted">Юнит {u.unit}</p>
                  <h2 className="text-lg font-semibold">{u.titleRu}</h2>
                  <p className="text-muted" lang="en">
                    {u.title}
                  </p>
                </div>
                {!ready && <Badge>Скоро</Badge>}
              </div>
              {ready && (
                <div className="mt-3">
                  <UnitStatus
                    lessonIds={unit!.lessons.map((l) => l.id)}
                    testKey={testKey(level.level, u.unit)}
                  />
                </div>
              )}
            </Card>
          );
          return (
            <li key={u.unit}>
              {ready ? (
                <Link href={`/course/${raw.toLowerCase()}/${u.unit}`} className="block rounded-xl">
                  {body}
                </Link>
              ) : (
                <div aria-disabled>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
