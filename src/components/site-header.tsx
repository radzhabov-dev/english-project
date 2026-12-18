"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/course", label: "Курс", short: "Курс", icon: "📚" },
  { href: "/vocabulary", label: "Словарь", short: "Словарь", icon: "🔤" },
  { href: "/interview", label: "Интервью", short: "Интервью", icon: "💼" },
  { href: "/placement", label: "Левел-тест", short: "Тест", icon: "🎯" },
  { href: "/profile", label: "Профиль", short: "Профиль", icon: "👤" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function SiteHeader({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2 sm:px-6">
          <Link href="/" className="shrink-0 rounded-md py-1 font-semibold tracking-tight">
            English<span className="text-accent">.dev</span>
          </Link>
          {/* На телефоне навигация живёт в нижней панели, сверху остаются логотип и тема. */}
          <nav aria-label="Основная навигация" className="-mx-1 hidden flex-1 gap-1 sm:flex">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-md px-2.5 py-2 text-sm ${
                    active ? "bg-accent-soft font-medium text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            {account}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <nav
        aria-label="Основная навигация (мобильная)"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] leading-tight ${
                    active ? "font-semibold text-accent" : "text-muted"
                  }`}
                >
                  <span aria-hidden="true" className="text-lg leading-none">
                    {item.icon}
                  </span>
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
