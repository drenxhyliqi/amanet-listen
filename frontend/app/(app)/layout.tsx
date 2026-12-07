"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { ApiError, meQuery } from "@/lib/api";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const me = useQuery(meQuery);

  const notLoggedIn = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (notLoggedIn) router.replace("/login");
  }, [notLoggedIn, router]);

  if (me.isPending || notLoggedIn) {
    return <p className="p-8 text-sm text-zinc-500">Loading…</p>;
  }
  if (me.isError) {
    return <p className="p-8 text-sm text-red-600">Could not reach the server.</p>;
  }
  return <>{children}</>;
}