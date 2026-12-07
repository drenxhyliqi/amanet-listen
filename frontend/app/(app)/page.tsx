"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { api, meQuery } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user } = useQuery(meQuery); // already cached by the guard

  const logout = useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.clear(); // forget all data from this session
      router.replace("/login");
    },
  });

  return (
    <main className="space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Amanet Listen</h1>
      <p className="text-sm text-zinc-600">
        Signed in as {user?.name} ({user?.email})
      </p>
      <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
        Log out
      </Button>
    </main>
  );
}