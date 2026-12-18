import { z } from "zod";

export const LEVELS = ["A1", "A2", "B1", "B2"] as const;
export const LevelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof LevelSchema>;

export const SECTIONS = [
  "grammar",
  "vocabulary",
  "phonetics",
  "spelling",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;
export const SectionSchema = z.enum(SECTIONS);
export type Section = z.infer<typeof SectionSchema>;

/** Ответ может иметь несколько правильных вариантов: "I'm" и "I am". */
const Answer = z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]);

const ExerciseBase = z.object({
  id: z.string().min(1),
  /** Короткое объяснение после ответа — разбор ошибки. */
  explain: z.string().optional(),
});

export const GapExerciseSchema = ExerciseBase.extend({
  type: z.literal("gap"),
  /** Пропуск обозначается ___ */
  prompt: z.string().includes("___"),
  answer: Answer,
  hint: z.string().optional(),
});

export const ChoiceExerciseSchema = ExerciseBase.extend({
  type: z.literal("choice"),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
});

export const OrderExerciseSchema = ExerciseBase.extend({
  type: z.literal("order"),
  /** Слова в перемешанном виде; правильный порядок — answer. */
  words: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
  ru: z.string().optional(),
});

export const DictationExerciseSchema = ExerciseBase.extend({
  type: z.literal("dictation"),
  /** Текст озвучивается через Web Speech API, ученик печатает услышанное. */
  text: z.string().min(1),
  hint: z.string().optional(),
});

export const ListenChoiceExerciseSchema = ExerciseBase.extend({
  type: z.literal("listen"),
  /** Что озвучить. */
  audio: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
});

export const ExerciseSchema = z.discriminatedUnion("type", [
  GapExerciseSchema,
  ChoiceExerciseSchema,
  OrderExerciseSchema,
  DictationExerciseSchema,
  ListenChoiceExerciseSchema,
]);
export type Exercise = z.infer<typeof ExerciseSchema>;

export const VocabItemSchema = z.object({
  word: z.string().min(1),
  ipa: z.string().regex(/^\/.+\/$/, "IPA пишется в слешах: /trɪp/"),
  ru: z.string().min(1),
  level: LevelSchema,
  tags: z.array(z.string()).default([]),
  example: z.string().optional(),
  /** general — разговорная лексика курса, it — термины из модуля «Интервью». */
  kind: z.enum(["general", "it"]).default("general"),
});
export type VocabItem = z.infer<typeof VocabItemSchema>;

export const DialogueLineSchema = z.object({
  speaker: z.string().min(1),
  text: z.string().min(1),
});

export const MinimalPairSchema = z.object({
  a: z.string(),
  b: z.string(),
  ipaA: z.string(),
  ipaB: z.string(),
});

export const TaskSchema = z.object({
  prompt: z.string().min(1),
  checklist: z.array(z.string()).default([]),
  /** Образец ответа, открывается по кнопке. */
  model: z.string().optional(),
  /** Рекомендуемое время ответа в секундах (говорение). */
  seconds: z.number().int().positive().optional(),
});

export const LessonSchema = z.object({
  id: z.string().regex(/^[a-c][12]-u\d{2}-[a-z]+(-[a-z0-9-]+)?$/),
  level: LevelSchema,
  unit: z.number().int().positive(),
  section: SectionSchema,
  title: z.string().min(1),
  titleRu: z.string().min(1),
  situation: z.string().min(1),
  /** Простой markdown: абзацы, **жирный**, `код`, списки "- ", заголовки "### ". */
  explanation: z.string().default(""),
  examples: z.array(z.string()).default([]),
  /** Текст для чтения. */
  text: z.string().optional(),
  /** Диалог для аудирования. */
  dialogue: z.array(DialogueLineSchema).optional(),
  minimalPairs: z.array(MinimalPairSchema).optional(),
  task: TaskSchema.optional(),
  exercises: z.array(ExerciseSchema).default([]),
  vocab: z.array(VocabItemSchema).default([]),
});
export type Lesson = z.infer<typeof LessonSchema>;

export const UnitSchema = z.object({
  level: LevelSchema,
  unit: z.number().int().positive(),
  title: z.string().min(1),
  titleRu: z.string().min(1),
  goal: z.string().min(1),
  lessons: z.array(LessonSchema).min(1),
  test: z.array(ExerciseSchema).min(1),
});
export type Unit = z.infer<typeof UnitSchema>;

/** Карта курса: все уровни и темы юнитов, даже если контента юнита ещё нет. */
export const CourseMapSchema = z.object({
  levels: z.array(
    z.object({
      level: LevelSchema,
      title: z.string(),
      duration: z.string(),
      outcome: z.string(),
      units: z.array(z.object({ unit: z.number().int().positive(), titleRu: z.string(), title: z.string() })),
    }),
  ),
});
export type CourseMap = z.infer<typeof CourseMapSchema>;

export const PlacementQuestionSchema = z.object({
  id: z.string(),
  level: LevelSchema,
  /** Партия внутри уровня: 1 или 2 (по 5 вопросов). */
  batch: z.union([z.literal(1), z.literal(2)]),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.string(),
});
export type PlacementQuestion = z.infer<typeof PlacementQuestionSchema>;

export const InterviewCategorySchema = z.enum(["intro", "behavioral", "technical", "closing"]);
export type InterviewCategory = z.infer<typeof InterviewCategorySchema>;

export const InterviewQuestionSchema = z.object({
  id: z.string(),
  category: InterviewCategorySchema,
  question: z.string(),
  ru: z.string(),
  /** Использовать формат STAR. */
  star: z.boolean().default(false),
  seconds: z.number().int().positive().default(120),
  tips: z.array(z.string()).default([]),
  starters: z.array(z.string()).default([]),
});
export type InterviewQuestion = z.infer<typeof InterviewQuestionSchema>;

export const InterviewContentSchema = z.object({
  questions: z.array(InterviewQuestionSchema),
  phrases: z.array(z.object({ situation: z.string(), phrases: z.array(z.string()) })),
  mistakes: z.array(z.object({ wrong: z.string(), right: z.string(), note: z.string() })),
  pronunciation: z.array(z.object({ word: z.string(), say: z.string(), ipa: z.string().optional() })),
});
export type InterviewContent = z.infer<typeof InterviewContentSchema>;
