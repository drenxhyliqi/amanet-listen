"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eraser } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { PlainSelect } from "@/components/plain-select";
import { ResultDetails } from "@/components/review/result-details";
import { ResultList } from "@/components/review/result-list";
import { api, resultsQuery, type Search } from "@/lib/api";
import { BUTTON_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Tab = "pending_review" | "filtered_out";

export default function ReviewPage() {
  // useSearchParams needs Suspense around it, or the build fails.
  return (
    <Suspense fallback={<p className="p-8 text-sm text-soft">Loading…</p>}>
      <ReviewQueue />
    </Suspense>
  );
}

function ReviewQueue() {
  // set when coming from a search or a row on the Discover page
  const [searchId, setSearchId] = useState<string | null>(
    useSearchParams().get("search"),
  );
  const [tab, setTab] = useState<Tab>("pending_review");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const queryClient = useQueryClient();

  // only clears what the filter shows, so one search can be cleared on its own
  const clear = useMutation({
    mutationFn: () =>
      api<{ cleared: number }>(
        `/results/clear${searchId ? `?search_id=${searchId}` : ""}`,
        { method: "POST" },
      ),
    onSuccess: () => {
      setConfirming(false);
      setSelectedId(null);
      queryClient.invalidateQueries({ queryKey: ["results"] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
  });

  const results = useQuery(resultsQuery(tab, searchId));
  const searches = useQuery({
    queryKey: ["searches"],
    queryFn: () => api<Search[]>("/searches"),
  });

  const list = results.data ?? [];
  const selected = list.find((r) => r.id === selectedId) ?? list[0] ?? null;

  return (
    <div className="space-y-8 p-4 md:p-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Review queue</h1>
        <p className="text-soft">
          Read each post and its suggested reply. Nothing is sent automatically.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-tint/10 pb-6">
        <PlainSelect
          value={tab}
          onChange={(e) => {
            setTab(e.target.value as Tab);
            setSelectedId(null);
          }}
          aria-label="Status"
          className="h-10"
        >
          <option value="pending_review">Pending review</option>
          <option value="filtered_out">Filtered out</option>
        </PlainSelect>
        <PlainSelect
          value={searchId ?? ""}
          onChange={(e) => {
            setSearchId(e.target.value || null);
            setSelectedId(null);
          }}
          aria-label="Search"
          className="h-10 max-w-64"
        >
          <option value="">All searches</option>
          {searches.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </PlainSelect>
        {(tab !== "pending_review" || searchId) && (
          <button
            type="button"
            onClick={() => {
              setTab("pending_review");
              setSearchId(null);
              setSelectedId(null);
            }}
            className="px-2 text-sm text-soft hover:text-strong"
          >
            Reset
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold">Posts</h2>
        <span className="rounded-md bg-tint/10 px-1.5 text-xs text-body">
          {list.length}
        </span>
        <span className="ml-auto text-sm text-subtle">Most recent first</span>
        {tab === "pending_review" && list.length > 0 && !confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={cn(BUTTON_SECONDARY, "h-9")}
          >
            <Eraser className="size-4" />
            Clear queue
          </button>
        )}
      </div>

      {confirming && (
        // asked first, because this removes every post the filter shows
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <p className="mr-auto">
            Remove all {list.length} posts from the queue? Nothing is sent. They
            show in History as cleared.
          </p>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className={cn(BUTTON_SECONDARY, "h-9")}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => clear.mutate()}
            disabled={clear.isPending}
            className="inline-flex h-9 items-center rounded-lg bg-red-600 px-4 font-semibold text-white hover:bg-red-700 disabled:opacity-40"
          >
            {clear.isPending ? "Clearing…" : `Clear ${list.length} posts`}
          </button>
        </div>
      )}
      {clear.isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          {clear.error.message}
        </p>
      )}

      {results.isPending && <p className="text-sm text-soft">Loading…</p>}
      {results.isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          {results.error.message}
        </p>
      )}

      {results.isSuccess && (
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="max-h-[calc(100vh-12rem)] overflow-y-auto rounded-lg border border-tint/10">
            <ResultList
              results={list}
              selectedId={selected?.id ?? null}
              onSelect={setSelectedId}
            />
          </div>
          <div className="rounded-lg border border-tint/10 md:sticky md:top-24">
            {selected ? (
              // new key per post, so the text box starts with that post's draft
              <ResultDetails
                key={selected.id}
                result={selected}
                onDone={() => setSelectedId(null)}
              />
            ) : (
              <p className="p-6 text-sm text-subtle">
                {tab === "pending_review"
                  ? "Nothing to review. Run a search on Discover Conversations to find posts."
                  : "Nothing was filtered out."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
