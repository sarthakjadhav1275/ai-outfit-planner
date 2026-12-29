"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV_TABS = [
  { href: "/planner", label: "Planner" },
  { href: "/closet", label: "Closet" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
];

export function FoldMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="6" className="fill-primary" />
      <path d="M9 11h14l-2 11H11L9 11Z" className="stroke-primary-foreground" strokeWidth="1.6" />
      <path d="M13 11a3 3 0 0 1 6 0" className="stroke-warmth-bright" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <div className="flex items-center gap-8">
            <Link href="/planner" className="flex items-center gap-2.5">
              <FoldMark />
              <span className="font-display text-2xl font-semibold tracking-[-0.02em]">
                Fold
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {NAV_TABS.map((tab) => {
                const active =
                  pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-sm transition-colors duration-150",
                      active
                        ? "bg-primary font-medium text-primary-foreground"
                        : "text-secondary-foreground hover:bg-surface hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {session?.user?.name || ""}
            </span>

            <Button
              variant="outline"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>

        <nav aria-label="Mobile navigation" className="flex gap-1.5 overflow-x-auto px-5 pb-3 md:hidden">
          {NAV_TABS.map((tab) => {
            const active =
              pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-secondary-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8">{children}</main>

      <footer className="mt-8 border-t border-border py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 text-xs text-muted-foreground md:px-8">
          <span>Fold — Tag once, plan with clear warmth &amp; rain rules</span>
          <span className="font-mono">Weather by Open-Meteo (CC BY 4.0) · Photos stay private</span>
        </div>
      </footer>
    </div>
  );
}
