"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { PLATFORM_LABELS } from "@/components/conversations-table";
import { api, type Search } from "@/lib/api";
import { BUTTON_PRIMARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg bg-tint/5 px-4 py-3">
      <p
        className={cn(
          "text-3xl font-semibold tabular-nums",
          accent && "text-brand-text",
        )}
      >
        {value}
      </p>
      <p className="text-sm text-soft">{label}</p>
    </div>
  );
}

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

  if (search.status === "failed") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-5 text-red-700 dark:text-red-300">
        <CircleAlert className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">The search failed</p>
          <p className="text-sm">{search.error}</p>
        </div>
      </div>
    );
  }

  const running = search.status === "running";
  const platforms = search.platforms
    .map((p) => PLATFORM_LABELS[p] ?? p)
    .join(" and ");
  // nothing is checked until all posts are fetched, so that tells us which step we're on
  const title = !running
    ? "Search finished"
    : search.checked_count === 0
      ? `Searching ${platforms}…`
      : "Checking each post…";

  return (
    <div className="space-y-5 rounded-lg border border-brand/40 bg-brand/5 p-5">
      <div className="flex items-center gap-3">
        {running ? (
          <LoaderCircle className="size-6 shrink-0 animate-spin text-brand-text" />
        ) : (
          <CircleCheck className="size-6 shrink-0 text-brand-text" />
        )}
        <div className="min-w-0">
          <p className="text-lg font-semibold">{title}</p>
          <p className="truncate text-sm text-soft">
            {search.keywords.join(", ")}
          </p>
        </div>
      </div>

      {running && (
        // the total isn't known in advance, so the bar just shows that work is going on
        <div className="h-1 overflow-hidden rounded-full bg-tint/10">
          <div className="h-full w-1/3 animate-[slide_1.2s_ease-in-out_infinite] rounded-full bg-brand" />
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Posts found" value={search.found_count} />
        <Stat label="Checked" value={search.checked_count} />
        <Stat label="Worth a reply" value={search.matched_count} accent />
      </div>

      {search.error && (
        // like X failing while Bluesky worked, the search is still done
        <p className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
          <CircleAlert className="size-4 shrink-0" />
          {search.error}
        </p>
      )}

      {!running && (
        <div className="flex flex-wrap items-center gap-3">
          {search.matched_count > 0 ? (
            <Link
              href={`/review?search=${search.id}`}
              className={BUTTON_PRIMARY}
            >
              Review {search.matched_count}{" "}
              {search.matched_count === 1 ? "post" : "posts"}
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <p className="text-sm text-soft">
              No post was worth a reply this time. Try other phrases.
            </p>
          )}
          <span className="text-sm text-subtle">
            The rest were filtered out, the review queue shows why.
          </span>
        </div>
      )}
    </div>
  );
}
