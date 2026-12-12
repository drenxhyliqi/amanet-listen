"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { LoadingScreen } from "@/components/loading-screen";
import { AppSidebar } from "@/components/sidebar";
import { TopBar } from "@/components/top-bar";
import { ApiError, meQuery } from "@/lib/api";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const me = useQuery(meQuery);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const notLoggedIn = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (notLoggedIn) router.replace("/login");
  }, [notLoggedIn, router]);

  if (me.isPending || notLoggedIn) {
    return <LoadingScreen />;
  }
  if (me.isError) {
    const status = me.error instanceof ApiError ? ` (${me.error.status})` : "";
    return (
      <p className="p-8 text-sm text-red-600 dark:text-red-400">
        Something went wrong{status}: {me.error.message}
      </p>
    );
  }

  return (
    <div className="flex min-h-screen bg-page text-strong">
      <AppSidebar
        user={me.data}
        open={menuOpen}
        collapsed={collapsed}
        onClose={() => setMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          user={me.data}
          onToggleSidebar={() => {
            // phones get the slide-in menu, bigger screens hide or show the sidebar
            if (window.matchMedia("(min-width: 768px)").matches) {
              setCollapsed((c) => !c);
            } else {
              setMenuOpen(true);
            }
          }}
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
