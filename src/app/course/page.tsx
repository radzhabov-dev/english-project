import Link from "next/link";
import type { Metadata } from "next";
import { getCourseMap, hasUnit } from "@/lib/content";
import { Badge, Card, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Курс" };

export default function CoursePage() {
  const { levels } = getCourseMap();
  return (
    <>
      <PageTitle kicker="Курс A1–B2" title="Уровни">
        Каждый уровень — 8 юнитов на разговорные темы, в каждом юните 8 разделов и тест.
      </PageTitle>
      <ul className="grid gap-3">
        {levels.map((l) => {
          const ready = l.units.filter((u) => hasUnit(l.level, u.unit)).length;
          return (
            <li key={l.level}>
              <Link href={`/course/${l.level.toLowerCase()}`} className="block rounded-xl">
                <Card className="transition-colors hover:border-accent">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-xl font-semibold">
                      {l.level} <span className="font-normal text-muted">· {l.title}</span>
                    </h2>
                    <span className="shrink-0 text-sm text-muted">{l.duration}</span>
                  </div>
                  <p className="mt-2">{l.outcome}</p>
                  <div className="mt-3">
                    {ready > 0 ? (
                      <Badge tone="ok">Доступно юнитов: {ready} из {l.units.length}</Badge>
                    ) : (
                      <Badge>Скоро</Badge>
                    )}
                  </div>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
