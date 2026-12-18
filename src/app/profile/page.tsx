import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { ProfileStats } from "@/components/profile";
import { AppearanceSettings } from "@/components/appearance-settings";
import { VoiceSettings } from "@/components/voice-settings";
import { AccountCard } from "@/components/account-card";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Профиль" };

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <PageTitle kicker="Профиль" title="Прогресс и настройки" />
      <Suspense fallback={<Card aria-busy>Загружаем аккаунт…</Card>}>
        <Account />
      </Suspense>
      <ProfileStats />
      <AppearanceSettings />
      <VoiceSettings />
    </div>
  );
}

async function Account() {
  const user = await getCurrentUser();
  return <AccountCard user={user && { name: user.name, email: user.email }} />;
}
