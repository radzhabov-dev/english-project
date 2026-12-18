import type { Metadata } from "next";
import { getInterview } from "@/lib/content";
import { Breadcrumbs, PageTitle } from "@/components/ui";
import { StarBuilder } from "@/components/star-builder";

export const metadata: Metadata = { title: "Конструктор STAR" };

export default function StarPage() {
  return (
    <>
      <Breadcrumbs items={[{ href: "/interview", label: "Интервью" }, { label: "Конструктор STAR" }]} />
      <PageTitle kicker="Behavioral" title="Конструктор STAR-историй">
        Situation → Task → Action → Result. Истории хранятся только в этом браузере.
      </PageTitle>
      <StarBuilder questions={getInterview().questions} />
    </>
  );
}
