"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell, CircleHelp, LogOut, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { initials, resultsQuery, type User } from "@/lib/api";
import { useLogout } from "@/lib/use-logout";

const PAGE_TITLES: Record<string, string> = {
  "/search": "Discover Conversations",
  "/review": "Review queue",
  "/history": "History",
};

type Menu = "help" | "profile" | null;

type Props = { user: User; onToggleSidebar: () => void };

export function TopBar({ user, onToggleSidebar }: Props) {
  const pathname = usePathname();
  const [menu, setMenu] = useState<Menu>(null);
  const menusRef = useRef<HTMLDivElement>(null);

  // The bell shows how many replies are waiting for a person.
  const pending = useQuery(resultsQuery("pending_review"));
  const waiting = pending.data?.length ?? 0;

  const logout = useLogout();

  // Close an open menu when clicking anywhere else.
  useEffect(() => {
    if (!menu) return;
    function onClick(e: MouseEvent) {
      if (!menusRef.current?.contains(e.target as Node)) setMenu(null);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menu]);

  const title = Object.entries(PAGE_TITLES).find(([path]) =>
    pathname.startsWith(path),
  )?.[1];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-tint/10 bg-page px-4 md:px-8">
      <button
        onClick={onToggleSidebar}
        className="rounded-md p-1.5 text-soft hover:bg-tint/5 hover:text-strong"
        aria-label="Toggle sidebar"
      >
        <PanelLeft className="size-5" />
      </button>

      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 text-sm"
      >
        <span className="hidden text-subtle sm:inline">Amanet Listen</span>
        <span className="hidden text-faint sm:inline">/</span>
        <span className="truncate text-strong">{title}</span>
      </nav>

      <div ref={menusRef} className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "help" ? null : "help")}
            className="rounded-md p-2 text-soft hover:bg-tint/5 hover:text-strong"
            aria-label="Help"
            aria-expanded={menu === "help"}
          >
            <CircleHelp className="size-5" />
          </button>
          {menu === "help" && (
            <div className="absolute right-0 mt-2 w-72 space-y-3 rounded-lg border border-tint/10 bg-surface p-4 text-sm">
              <p className="font-medium">How it works</p>
              <ol className="list-decimal space-y-1.5 pl-4 text-soft">
                <li>Pick a life event and enter a few phrases.</li>
                <li>
                  We find public posts and draft a reply for the real ones.
                </li>
                <li>You review each reply, copy it and post it yourself.</li>
              </ol>
              <p className="text-xs text-subtle">
                The tool never posts or sends anything.
              </p>
            </div>
          )}
        </div>

        <Link
          href="/review"
          className="relative rounded-md p-2 text-soft hover:bg-tint/5 hover:text-strong"
          aria-label={`${waiting} replies waiting for review`}
          title={`${waiting} replies waiting for review`}
        >
          <Bell className="size-5" />
          {waiting > 0 && (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand" />
          )}
        </Link>

        <div className="relative ml-2">
          <button
            onClick={() => setMenu(menu === "profile" ? null : "profile")}
            className="flex size-9 items-center justify-center rounded-full bg-tint/10 text-xs font-medium hover:bg-tint/15"
            aria-label="Account"
            aria-expanded={menu === "profile"}
          >
            {initials(user.name)}
          </button>
          {menu === "profile" && (
            <div className="absolute right-0 mt-2 w-64 rounded-lg border border-tint/10 bg-surface p-1 text-sm">
              <div className="px-3 py-2">
                <p className="truncate font-medium">{user.name}</p>
                <p className="truncate text-xs text-subtle">{user.email}</p>
              </div>
              <div className="my-1 h-px bg-tint/10" />
              <button
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-body hover:bg-tint/5 hover:text-strong"
              >
                <LogOut className="size-4" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
