import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { resolveUnit, unitParams } from "@/lib/route-params";
import { testKey } from "@/lib/labels";
import { Breadcrumbs, PageTitle } from "@/components/ui";
import { UnitTest } from "@/components/lesson-parts";

export function generateStaticParams() {
  return unitParams();
}

export async function generateMetadata({ params }: PageProps<"/course/[level]/[unit]/test">) {
  const p = await params;
  const { unit } = resolveUnit(p.level, p.unit);
  return { title: `Тест · ${unit.level} юнит ${unit.unit}` };
}

// params читаем внутри Suspense: оболочка страницы общая для всех ссылок и навигация мгновенная.
export default function UnitTestPage({ params }: PageProps<"/course/[level]/[unit]/test">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UnitTestPageContent params={params} />
    </Suspense>
  );
}

async function UnitTestPageContent({ params }: Pick<PageProps<"/course/[level]/[unit]/test">, "params">) {
  const p = await params;
  const { level, unit, base } = resolveUnit(p.level, p.unit);
  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/course", label: "Курс" },
          { href: `/course/${level.toLowerCase()}`, label: level },
          { href: base, label: `Юнит ${unit.unit}` },
          { label: "Тест" },
        ]}
      />
      <PageTitle kicker={`${level} · Юнит ${unit.unit}`} title={`Тест: ${unit.titleRu}`}>
        Грамматика, лексика, орфография и аудирование юнита. Порог прохождения — 80%.
      </PageTitle>
      <UnitTest testKey={testKey(level, unit.unit)} exercises={unit.test} />
    </>
  );
}
