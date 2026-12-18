import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { readProgress, writeProgress } from "@/lib/db";

const MAX_BYTES = 2_000_000;

// Форма проверяется по верхнему уровню: содержимое пишет только наш же клиент своему владельцу.
const ProgressSchema = z.object({
  placement: z.object({ level: z.string(), score: z.number(), total: z.number(), at: z.string() }).nullable(),
  lessons: z.record(z.string(), z.object({ score: z.number(), total: z.number(), at: z.string(), section: z.string() })),
  tests: z.record(z.string(), z.object({ score: z.number(), total: z.number(), at: z.string() })),
  mistakes: z.array(z.object({ key: z.string(), at: z.string() }).loose()).max(500),
  activeDays: z.array(z.string()).max(1000),
  cards: z.record(z.string(), z.object({ ef: z.number(), interval: z.number(), reps: z.number(), due: z.string() })),
  stories: z.array(z.object({ id: z.string(), updatedAt: z.string() }).loose()).max(200),
  drafts: z.record(z.string(), z.object({ kind: z.string(), at: z.string() }).loose()).optional(),
});

const unauthorized = () => Response.json({ error: "unauthorized" }, { status: 401 });
const unavailable = (err: unknown) => {
  console.error("/api/progress", err);
  return Response.json({ error: "unavailable" }, { status: 503 });
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  let row;
  try {
    row = await readProgress(user.id);
  } catch (err) {
    return unavailable(err);
  }
  return Response.json(
    { data: row ? JSON.parse(row.data) : null, updatedAt: row?.updated_at ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const text = await request.text();
  if (text.length > MAX_BYTES) return Response.json({ error: "too large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const parsed = ProgressSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid progress" }, { status: 400 });

  try {
    return Response.json({ updatedAt: await writeProgress(user.id, JSON.stringify(body)) });
  } catch (err) {
    return unavailable(err);
  }
}
