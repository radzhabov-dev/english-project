import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { AccountButton, AccountFallback, SyncSlot } from "@/components/account";
import { Hydrate } from "@/components/hydrate";
import { appearanceScript } from "@/lib/appearance-script";

export const metadata: Metadata = {
  title: { default: "English for Devs — A1–B2 и интервью", template: "%s · English for Devs" },
  description: "Английский от A1 до B2 на живых разговорных темах и подготовка к интервью фронтенд-разработчика.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
};


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        >
          К содержимому
        </a>
        <Hydrate />
        <SiteHeader
          account={
            <Suspense fallback={<AccountFallback />}>
              <AccountButton />
            </Suspense>
          }
        />
        <Suspense fallback={null}>
          <SyncSlot />
        </Suspense>
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-6 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-line px-4 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-center text-sm text-muted sm:pb-6">
          Программа по уровням опирается на открытые описания CEFR. Весь учебный контент оригинальный.
        </footer>
      </body>
    </html>
  );
}
