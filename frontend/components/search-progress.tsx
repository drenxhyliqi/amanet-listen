"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect } from "react";

import { buttonVariants } from "@/components/ui/button";
import { api, type Search } from "@/lib/api";

export function SearchProgress({ searchId }: { searchId: number }) {
  const queryClient = useQueryClient();
  const { data: search } = useQuery({
    queryKey: ["search", searchId],
    queryFn: () => api<Search>(`/searches/${searchId}`),
    // Poll every 2 seconds while it runs, stop when it's done.
    refetchInterval: (query) =>
      query.state.data?.status === "running" ? 2000 : false,
  });

  // When the search finishes, reload the lists so the new posts show up.
  const finished = search !== undefined && search.status !== "running";
  useEffect(() => {
    if (finished) {
      queryClient.invalidateQueries({ queryKey: ["results"] });
      queryClient.invalidateQueries({ queryKey: ["searches"] });
    }
  }, [finished, queryClient]);

  if (!search) return null;

  if (search.status === "running") {
    return (
      <div className="rounded-lg border border-tint/10 bg-surface p-4 text-sm text-soft">
        {search.checked_count === 0
          ? `Searching… found ${search.found_count} posts so far.`
          : `Checking posts… ${search.checked_count} checked, ${search.found_count} found.`}
      </div>
    );
  }

  if (search.status === "failed") {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
        The search failed: {search.error}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-tint/10 bg-surface p-4">
      <p className="text-sm">
        <span className="font-medium">
          {search.matched_count} of {search.found_count} posts are worth a
          reply.
        </span>{" "}
        The others were filtered out, and you can see why in the review queue.
      </p>
      {search.error && (
        // like X failing while Bluesky worked, the search is still done
        <p className="text-sm text-amber-600 dark:text-amber-400">
          Note: {search.error}
        </p>
      )}
      <Link href={`/review?search=${search.id}`} className={buttonVariants()}>
        Go to review queue
      </Link>
    </div>
  );
}
