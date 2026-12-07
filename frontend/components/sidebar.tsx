"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { History, Inbox, LogOut, Search, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { api, type User } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/search", label: "New search", icon: Search },
  { href: "/review", label: "Review queue", icon: Inbox },
  { href: "/history", label: "History", icon: History },
];

type Props = {
  user: User;
  open: boolean; // only used on mobile: is the slide-in menu visible?
  onClose: () => void;
};

export function AppSidebar({ user, open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const logout = useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.clear(); // forget all data from this session
      router.replace("/login");
    },
  });

  return (
    <>
      {/* Dark backdrop behind the open menu on mobile; tapping it closes the menu. */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onClose} aria-hidden />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform",
          "md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="size-6 rounded-md bg-emerald-600" aria-hidden />
        <span className="font-semibold tracking-tight">Amanet Listen</span>
        <button
          onClick={onClose}
          className="ml-auto rounded-md p-1 text-zinc-500 hover:bg-zinc-100 md:hidden"
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                active && "bg-zinc-100 font-medium text-zinc-900",
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-zinc-200 p-4">
        <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
          <ShieldCheck className="size-3.5" />
          Public data · Official APIs only
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
      </aside>
    </>
  );
}