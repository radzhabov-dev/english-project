import type { Metadata } from "next";
import { getPlacementTest } from "@/lib/content";
import { PageTitle } from "@/components/ui";
import { PlacementTest } from "@/components/placement-test";

export const metadata: Metadata = { title: "Левел-тест" };

export default function PlacementPage() {
  return (
    <>
      <PageTitle kicker="Неделя 0" title="Левел-тест A1–B2">
        Определит, с какого уровня начинать. Результат сохранится в профиле.
      </PageTitle>
      <PlacementTest questions={getPlacementTest()} />
    </>
  );
}
