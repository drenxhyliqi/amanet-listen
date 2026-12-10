"use client";

import { useQuery } from "@tanstack/react-query";
import { History, Inbox, LogOut, Search, ShieldCheck, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/logo";
import { initials, resultsQuery, type User } from "@/lib/api";
import { useLogout } from "@/lib/use-logout";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/search", label: "Discover Conversations", icon: Search },
  { href: "/review", label: "Review queue", icon: Inbox, showCount: true },
  { href: "/history", label: "History", icon: History },
];

type Props = {
  user: User;
  open: boolean; // mobile only, is the slide-in menu open
  collapsed: boolean; // desktop only, shrinks the sidebar to just icons
  onClose: () => void;
};

export function AppSidebar({ user, open, collapsed, onClose }: Props) {
  const logout = useLogout();
  const pathname = usePathname();
  const pending = useQuery(resultsQuery("pending_review"));
  const waiting = pending.data?.length ?? 0;

  // Phones always get the full menu, so collapsing only applies from md up.
  const hideWhenCollapsed = collapsed && "md:hidden";

  return (
    <>
      {/* Mobile backdrop, tapping it closes the menu. */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-tint/10 bg-page transition-[transform,width]",
          "md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          collapsed && "md:w-[72px]",
        )}
      >
        <div className="relative flex h-16 items-center justify-center px-5">
          <span className={cn(hideWhenCollapsed)}>
            <Logo className="h-9 w-auto" />
          </span>
          {collapsed && (
            <Image
              src="/brand/amanet-listen-icon.png"
              alt="Amanet Listen"
              width={254}
              height={143}
              className="hidden h-7 w-auto md:block"
            />
          )}
          <button
            onClick={onClose}
            className="absolute right-4 rounded-md p-1 text-soft hover:bg-tint/5 md:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <p
          className={cn(
            "px-5 pt-4 pb-2 text-xs font-medium tracking-wider text-subtle uppercase",
            hideWhenCollapsed,
          )}
        >
          Workspace
        </p>
        <nav className={cn("flex-1 space-y-1 px-3", collapsed && "md:pt-4")}>
          {NAV.map(({ href, label, icon: Icon, showCount }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                title={collapsed ? label : undefined}
                aria-label={label}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-base text-soft hover:bg-tint/5 hover:text-strong",
                  active && "bg-tint/10 font-medium text-strong",
                  collapsed && "md:justify-center md:px-0",
                )}
              >
                <Icon
                  className={cn("size-5 shrink-0", active && "text-brand-text")}
                />
                <span className={cn("truncate", hideWhenCollapsed)}>
                  {label}
                </span>
                {showCount && waiting > 0 && (
                  <>
                    <span
                      className={cn(
                        "ml-auto rounded bg-tint/10 px-1.5 text-xs text-body",
                        hideWhenCollapsed,
                      )}
                    >
                      {waiting}
                    </span>
                    {/* collapsed, the count turns into a small dot on the icon */}
                    {collapsed && (
                      <span className="absolute top-2 right-4 hidden size-2 rounded-full bg-brand md:block" />
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <div className={cn("space-y-2 p-5", hideWhenCollapsed)}>
          <ShieldCheck className="size-5 text-soft" />
          <p className="text-sm font-medium">A human touch. Always.</p>
          <p className="text-xs text-subtle">
            Every reply stays in your hands. The tool never posts anything.
          </p>
        </div>
        {collapsed && (
          <div
            className="hidden justify-center p-5 md:flex"
            title="A human touch. Always."
          >
            <ShieldCheck className="size-5 text-soft" />
          </div>
        )}

        <div
          className={cn(
            "flex items-center gap-3 border-t border-tint/10 p-4",
            collapsed && "md:flex-col md:px-2",
          )}
        >
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tint/10 text-xs font-medium"
            title={collapsed ? user.name : undefined}
          >
            {initials(user.name)}
          </span>
          <div className={cn("min-w-0 flex-1", hideWhenCollapsed)}>
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-subtle">{user.email}</p>
          </div>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="rounded-md p-2 text-soft hover:bg-tint/5 hover:text-strong"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
    </>
  );
}
