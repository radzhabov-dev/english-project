"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth-actions";
import { Card, buttonClass } from "./ui";

type Mode = "login" | "register";

export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? signIn : signUp, {});
  const [showPw, setShowPw] = useState(false);
  const id = useId();
  const fe = state.fieldErrors ?? {};
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <Card className="mx-auto max-w-md">
      <form action={action} noValidate className="space-y-4">
        {next && <input type="hidden" name="next" value={next} />}

        {mode === "register" && (
          <Field
            id={`${id}-name`}
            name="name"
            label="Имя"
            autoComplete="name"
            defaultValue={state.values?.name}
            error={fe.name}
          />
        )}
        <Field
          id={`${id}-email`}
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state.values?.email}
          error={fe.email}
        />
        <Field
          id={`${id}-password`}
          name="password"
          type={showPw ? "text" : "password"}
          label="Пароль"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "register" ? "Минимум 8 символов" : undefined}
          error={fe.password}
          trailing={
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-pressed={showPw}
              className="rounded-md px-2 py-1 text-sm text-muted hover:text-fg"
            >
              {showPw ? "Скрыть" : "Показать"}
            </button>
          }
        />

        {state.error && (
          <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
          {pending ? "Подождите…" : mode === "login" ? "Войти" : "Создать аккаунт"}
        </button>

        <p className="text-center text-sm text-muted">
          {mode === "login" ? (
            <>
              Нет аккаунта?{" "}
              <Link href={`/register${nextQuery}`} className="font-medium text-accent underline-offset-2 hover:underline">
                Зарегистрироваться
              </Link>
            </>
          ) : (
            <>
              Уже есть аккаунт?{" "}
              <Link href={`/login${nextQuery}`} className="font-medium text-accent underline-offset-2 hover:underline">
                Войти
              </Link>
            </>
          )}
        </p>
      </form>
    </Card>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  trailing,
  ...input
}: React.ComponentProps<"input"> & { id: string; label: string; error?: string; hint?: string; trailing?: React.ReactNode }) {
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-bg focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent ${
          error ? "border-bad" : "border-line"
        }`}
      >
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          required
          className="field-input min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2.5 text-base"
          {...input}
        />
        {trailing}
      </div>
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-sm text-bad">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
