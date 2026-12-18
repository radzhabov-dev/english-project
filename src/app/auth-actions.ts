"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clearFailures,
  endSession,
  getCurrentUser,
  getDummyHash,
  hashPassword,
  isLockedOut,
  registerFailure,
  startSession,
  verifyPassword,
} from "@/lib/auth";
import { deleteUser, findUserByEmail, insertUser } from "@/lib/db";

export type AuthState = {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
  values?: { name?: string; email?: string };
};

const email = z.string().trim().toLowerCase().pipe(z.email({ error: "Введите корректный email" })).pipe(z.string().max(200));
const password = z
  .string()
  .min(8, { error: "Пароль — минимум 8 символов" })
  .max(200, { error: "Слишком длинный пароль" });

const SignUp = z.object({
  name: z.string().trim().min(1, { error: "Как к вам обращаться?" }).max(60, { error: "Не длиннее 60 символов" }),
  email,
  password,
});
const SignIn = z.object({ email, password: z.string().min(1, { error: "Введите пароль" }).max(200) });

/** Куда вернуть после входа: только внутренние пути. */
function safeNext(formData: FormData) {
  const next = String(formData.get("next") ?? "");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/profile";
}

const UNAVAILABLE = "Сервис аккаунтов временно недоступен. Попробуйте позже — прогресс пока сохраняется на этом устройстве.";

function fieldErrors(error: z.ZodError): AuthState["fieldErrors"] {
  const out: AuthState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as "name" | "email" | "password";
    out[key] ??= issue.message;
  }
  return out;
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = { name: formData.get("name"), email: formData.get("email"), password: formData.get("password") };
  const values = { name: String(raw.name ?? ""), email: String(raw.email ?? "") };
  const parsed = SignUp.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const { name, email, password } = parsed.data;
  try {
    if (await findUserByEmail(email)) {
      return { fieldErrors: { email: "Этот email уже зарегистрирован. Войдите в аккаунт." }, values };
    }
    const id = randomUUID();
    await insertUser({ id, email, name, password_hash: await hashPassword(password), created_at: new Date().toISOString() });
    await startSession(id);
  } catch (err) {
    console.error("signUp", err);
    return { error: UNAVAILABLE, values };
  }
  redirect(safeNext(formData));
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = { email: formData.get("email"), password: formData.get("password") };
  const values = { email: String(raw.email ?? "") };
  const parsed = SignIn.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  if (isLockedOut(email)) return { error: "Слишком много попыток. Попробуйте через 15 минут.", values };

  try {
    const user = await findUserByEmail(email);
    // Проверяем хеш и для несуществующего email, чтобы время ответа не отличалось.
    const ok = await verifyPassword(password, user?.password_hash ?? (await getDummyHash()));
    if (!user || !ok) {
      registerFailure(email);
      return { error: "Неверный email или пароль.", values };
    }
    clearFailures(email);
    await startSession(user.id);
  } catch (err) {
    console.error("signIn", err);
    return { error: UNAVAILABLE, values };
  }
  redirect(safeNext(formData));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function deleteAccount() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await endSession();
  await deleteUser(user.id);
  redirect("/");
}
