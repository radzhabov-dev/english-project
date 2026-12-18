"use client";

import { useTransition } from "react";
import { deleteAccount, signOut } from "@/app/auth-actions";
import { pickProgress, useProgress } from "@/store/progress";
import { push, useSyncStatus } from "./progress-sync";
import { Button, ButtonLink, Card } from "./ui";

const STATUS: Record<string, string> = {
  off: "Синхронизация запускается…",
  syncing: "Сохраняем…",
  synced: "Прогресс сохранён в аккаунте",
  error: "Нет связи с сервером — прогресс сохранён в браузере и отправится позже",
};

export function AccountCard({ user }: { user: { name: string; email: string } | null }) {
  const status = useSyncStatus();
  const [pending, start] = useTransition();

  if (!user) {
    return (
      <Card>
        <h2 className="mb-1 font-semibold">Аккаунт</h2>
        <p className="mb-3 text-sm text-muted">
          Сейчас прогресс хранится только в этом браузере. Войдите, чтобы он сохранялся в аккаунте и был доступен на
          телефоне и компьютере. Уже сделанное перенесётся автоматически.
        </p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/register?next=/profile">Создать аккаунт</ButtonLink>
          <ButtonLink href="/login?next=/profile" variant="secondary">
            Войти
          </ButtonLink>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-fg">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{user.name}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
      </div>
      <p role="status" className={`mt-3 text-sm ${status.state === "error" ? "text-bad" : "text-muted"}`}>
        {status.state === "synced" ? "✓ " : ""}
        {STATUS[status.state]}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              // Сначала отправляем последние изменения, потом выходим.
              await push(pickProgress(useProgress.getState()));
              await signOut();
            })
          }
        >
          Выйти
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          className="text-bad"
          onClick={() => {
            if (!confirm("Удалить аккаунт и весь сохранённый в нём прогресс? Это нельзя отменить.")) return;
            start(async () => {
              await deleteAccount();
            });
          }}
        >
          Удалить аккаунт
        </Button>
      </div>
    </Card>
  );
}
