import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/ui";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Вход" };

export default function Page({ searchParams }: PageProps<"/login">) {
  return (
    <div>
      <PageTitle kicker="Аккаунт" title="Вход">
        Войдите, чтобы прогресс, карточки и STAR-истории сохранялись на сервере и были доступны с любого устройства.
      </PageTitle>
      <Suspense fallback={<AuthForm mode="login" />}>
        <WithNext searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  return <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />;
}
