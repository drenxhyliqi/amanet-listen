"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { api, type Search } from "@/lib/api";

export function SearchProgress({ searchId }: { searchId: number }) {
  const { data: search } = useQuery({
    queryKey: ["search", searchId],
    queryFn: () => api<Search>(`/searches/${searchId}`),
    // Poll every 2 seconds while it runs, stop when it's done.
    refetchInterval: (query) => (query.state.data?.status === "running" ? 2000 : false),
  });

  if (!search) return null;

  if (search.status === "running") {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
        {search.checked_count === 0
          ? `Searching… found ${search.found_count} posts so far.`
          : `Checking posts… ${search.checked_count} checked, ${search.found_count} found.`}
      </div>
    );
  }

  if (search.status === "failed") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        The search failed: {search.error}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-sm">
        <span className="font-medium">
          {search.matched_count} of {search.found_count} posts are worth a reply.
        </span>{" "}
        The others were filtered out, and you can see why in the review queue.
      </p>
      {search.error && (
        // like X failing while Bluesky worked, the search is still done
        <p className="text-sm text-amber-700">Note: {search.error}</p>
      )}
      <Link href={`/review?search=${search.id}`} className={buttonVariants()}>
        Go to review queue
      </Link>
    </div>
  );
}