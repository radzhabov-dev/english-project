import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { resolveUnit, unitParams } from "@/lib/route-params";
import { SECTION_LABELS, testKey } from "@/lib/labels";
import { Breadcrumbs, Card, PageTitle } from "@/components/ui";
import { LessonBadge, UnitStatus } from "@/components/lesson-parts";

export function generateStaticParams() {
  return unitParams();
}

export async function generateMetadata({ params }: PageProps<"/course/[level]/[unit]">) {
  const p = await params;
  const { unit } = resolveUnit(p.level, p.unit);
  return { title: `${unit.level} · ${unit.titleRu}` };
}

// params читаем внутри Suspense: оболочка страницы общая для всех ссылок и навигация мгновенная.
export default function UnitPage({ params }: PageProps<"/course/[level]/[unit]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UnitPageContent params={params} />
    </Suspense>
  );
}

async function UnitPageContent({ params }: Pick<PageProps<"/course/[level]/[unit]">, "params">) {
  const p = await params;
  const { level, unit, base } = resolveUnit(p.level, p.unit);
  const tKey = testKey(level, unit.unit);

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/course", label: "Курс" },
          { href: `/course/${level.toLowerCase()}`, label: level },
          { label: `Юнит ${unit.unit}` },
        ]}
      />
      <PageTitle kicker={`${level} · Юнит ${unit.unit} · ${unit.title}`} title={unit.titleRu}>
        {unit.goal}
      </PageTitle>
      <div className="mb-6">
        <UnitStatus lessonIds={unit.lessons.map((l) => l.id)} testKey={tKey} />
      </div>
      <ol className="grid gap-2 sm:grid-cols-2">
        {unit.lessons.map((l, i) => (
          <li key={l.id}>
            <Link href={`${base}/${l.section}`} className="block h-full rounded-xl">
              <Card className="h-full transition-colors hover:border-accent">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-muted">
                    <span aria-hidden>{SECTION_LABELS[l.section].icon} </span>
                    {i + 1}. {SECTION_LABELS[l.section].ru}
                  </p>
                  <LessonBadge lessonId={l.id} />
                </div>
                <h2 className="mt-1 font-semibold">{l.titleRu}</h2>
                <p className="text-sm text-muted" lang="en">
                  {l.title}
                </p>
              </Card>
            </Link>
          </li>
        ))}
        <li className="sm:col-span-2">
          <Link href={`${base}/test`} className="block rounded-xl">
            <Card className="border-accent transition-colors hover:bg-accent-soft">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">
                  <span aria-hidden>🏁 </span>Тест юнита · {unit.test.length} заданий
                </h2>
                <LessonBadge lessonId={tKey} />
              </div>
              <p className="text-sm text-muted">Проверьте всё, что прошли в юните.</p>
            </Card>
          </Link>
        </li>
      </ol>
    </>
  );
}
