import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/ui";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Регистрация" };

export default function Page({ searchParams }: PageProps<"/register">) {
  return (
    <div>
      <PageTitle kicker="Аккаунт" title="Регистрация">
        Создайте аккаунт — прогресс из этого браузера перенесётся в него автоматически.
      </PageTitle>
      <Suspense fallback={<AuthForm mode="register" />}>
        <WithNext searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WithNext({ searchParams }: { searchParams: PageProps<"/register">["searchParams"] }) {
  const { next } = await searchParams;
  return <AuthForm mode="register" next={typeof next === "string" ? next : undefined} />;
}
