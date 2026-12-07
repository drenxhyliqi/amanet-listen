"use client";

import { useQuery } from "@tanstack/react-query";
import { Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AppSidebar } from "@/components/sidebar";
import { ApiError, meQuery } from "@/lib/api";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const me = useQuery(meQuery);
  const [menuOpen, setMenuOpen] = useState(false);

  const notLoggedIn = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (notLoggedIn) router.replace("/login");
  }, [notLoggedIn, router]);

  if (me.isPending || notLoggedIn) {
    return <p className="p-8 text-sm text-zinc-500">Loading…</p>;
  }
  if (me.isError) {
    const status = me.error instanceof ApiError ? ` (${me.error.status})` : "";
    return <p className="p-8 text-sm text-red-600">Something went wrong{status}: {me.error.message}</p>;
  }

  return (
    <div className="flex min-h-screen bg-zinc-50">
      <AppSidebar user={me.data} open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar, only on mobile. */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 md:hidden">
          <button
            onClick={() => setMenuOpen(true)}
            className="rounded-md p-1 text-zinc-600 hover:bg-zinc-100"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <span className="font-semibold tracking-tight">Amanet Listen</span>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}