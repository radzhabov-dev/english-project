import Link from "next/link";
import { getCourseMap } from "@/lib/content";
import { Card } from "@/components/ui";
import { NextStep } from "@/components/profile";

const PLAN = [
  { weeks: "Неделя 0", title: "Точка отсчёта", text: "Левел-тест и запись минуты рассказа о себе." },
  { weeks: "Недели 1–8", title: "A1", text: "Грамматика A1, звуки IPA, знакомство и быт. Итог: рассказ о себе." },
  { weeks: "Недели 9–20", title: "A2", text: "Прошедшее и будущее, путешествия и планы. Итог: рассказ о поездке." },
  { weeks: "Недели 21–32", title: "B1", text: "Пассив, условные, мнения. С 25-й недели — STAR-истории." },
  { weeks: "Недели 33–48", title: "B2", text: "Все условные, дискуссии. С 40-й недели — mock-интервью раз в неделю." },
];

const DAY = [
  ["Грамматика", 20, "тест → правило → упражнения → 5 своих предложений"],
  ["Лексика", 15, "10 новых слов в карточки"],
  ["Аудирование / чтение", 20, "видео, подкаст или текст по теме юнита"],
  ["Фонетика", 5, "один звук или сложные термины, shadowing"],
  ["Говорение", 15, "запись себя; раз в неделю — вопрос из банка интервью"],
] as const;

export default function Home() {
  const { levels } = getCourseMap();
  const first = levels[0];
  return (
    <div className="space-y-10">
      <section>
        <p className="mb-2 text-sm font-medium text-accent">A1 → B2 за 9–12 месяцев</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Английский для фронтенд-разработчика: от «Hi, I&apos;m…» до интервью
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Курс на живых разговорных темах — знакомство, еда, путешествия, истории из жизни. Технический английский и
          подготовка к интервью — в отдельном модуле.
        </p>
      </section>

      <NextStep firstLesson={`/course/${first.level.toLowerCase()}/1/grammar`} />

      <section aria-labelledby="modules">
        <h2 id="modules" className="mb-3 text-xl font-semibold">
          Разделы
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ["/course", "📚", "Курс", "4 уровня × 8 юнитов × 8 разделов"],
            ["/vocabulary", "🗂️", "Словарь", "Карточки с IPA, озвучкой и SM-2"],
            ["/interview", "💼", "Интервью", "Банк вопросов, STAR, таймер и запись"],
            ["/placement", "🎯", "Левел-тест", "Адаптивный тест до 40 вопросов"],
          ].map(([href, icon, title, text]) => (
            <li key={href}>
              <Link href={href} className="block h-full rounded-xl">
                <Card className="h-full transition-colors hover:border-accent">
                  <p className="text-lg font-semibold">
                    <span aria-hidden>{icon} </span>
                    {title}
                  </p>
                  <p className="text-sm text-muted">{text}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="plan">
        <h2 id="plan" className="mb-3 text-xl font-semibold">
          План занятий
        </h2>
        <ol className="relative space-y-4 border-l-2 border-line pl-5">
          {PLAN.map((p) => (
            <li key={p.weeks} className="relative">
              <span aria-hidden className="absolute -left-[1.72rem] top-1.5 size-3 rounded-full bg-accent" />
              <p className="text-sm text-muted">{p.weeks}</p>
              <p className="font-semibold">{p.title}</p>
              <p className="text-muted">{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="day">
        <h2 id="day" className="mb-3 text-xl font-semibold">
          Типовой день · ≈ 75 минут
        </h2>
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-line">
            {DAY.map(([name, min, what]) => (
              <li key={name} className="flex items-center gap-4 px-4 py-3">
                <span className="w-14 shrink-0 text-right font-mono text-lg tabular-nums">{min}′</span>
                <span>
                  <span className="font-medium">{name}</span>
                  <span className="block text-sm text-muted">{what}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
