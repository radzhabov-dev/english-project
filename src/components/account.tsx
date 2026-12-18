import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ProgressSync } from "./progress-sync";

/** Кнопка аккаунта в шапке. Читает cookie, поэтому рендерится за <Suspense>. */
export async function AccountButton() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/login" className="whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-accent hover:underline">
        Войти
      </Link>
    );
  }
  return (
    <Link
      href="/profile"
      aria-label={`Аккаунт: ${user.name}`}
      title={user.email}
      className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-fg"
    >
      {user.name.trim().charAt(0).toUpperCase() || "?"}
    </Link>
  );
}

export function AccountFallback() {
  return <span aria-hidden className="block size-9" />;
}

/** Включает синхронизацию прогресса для вошедшего пользователя. */
export async function SyncSlot() {
  const user = await getCurrentUser();
  return <ProgressSync userId={user?.id ?? null} />;
}
