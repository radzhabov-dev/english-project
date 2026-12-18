import type { Metadata } from "next";
import { getAllVocab } from "@/lib/content";
import { PageTitle } from "@/components/ui";
import { Vocabulary } from "@/components/vocabulary";

export const metadata: Metadata = { title: "Словарь" };

export default function VocabularyPage() {
  const items = getAllVocab();
  return (
    <>
      <PageTitle kicker="Словарь" title="Карточки и повторение">
        Слова из пройденных юнитов и IT-термины для интервью: с транскрипцией, озвучкой и примером.
      </PageTitle>
      <Vocabulary items={items} />
    </>
  );
}
