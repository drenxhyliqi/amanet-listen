"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { ResultDetails } from "@/components/review/result-details";
import { ResultList } from "@/components/review/result-list";
import { api, type Result } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "pending_review" | "filtered_out";

export default function ReviewPage() {
  // useSearchParams needs Suspense around it, or the build fails.
  return (
    <Suspense fallback={<p className="p-8 text-sm text-zinc-500">Loading…</p>}>
      <ReviewQueue />
    </Suspense>
  );
}

function ReviewQueue() {
  const searchId = useSearchParams().get("search"); // set when coming from a search
  const [tab, setTab] = useState<Tab>("pending_review");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const results = useQuery({
    queryKey: ["results", tab, searchId],
    queryFn: () => api<Result[]>(`/results?status=${tab}${searchId ? `&search_id=${searchId}` : ""}`),
  });

  const list = results.data ?? [];
  const selected = list.find((r) => r.id === selectedId) ?? list[0] ?? null;

  return (
    <div className="space-y-4 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <p className="mt-1 text-sm text-zinc-500">Review each suggested reply. Nothing is sent automatically.</p>
        {searchId && (
          <p className="mt-1 text-xs text-zinc-500">
            Showing one search.{" "}
            <Link href="/review" className="text-emerald-700 hover:underline">
              Show all
            </Link>
          </p>
        )}
      </div>

      <div className="inline-flex rounded-lg bg-zinc-100 p-1 text-sm">
        {(["pending_review", "filtered_out"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setSelectedId(null);
            }}
            className={cn("rounded-md px-3 py-1.5", tab === t ? "bg-white font-medium shadow-sm" : "text-zinc-600")}
          >
            {t === "pending_review" ? "To review" : "Filtered out"}
          </button>
        ))}
      </div>

      {results.isPending && <p className="text-sm text-zinc-500">Loading…</p>}
      {results.isError && <p className="text-sm text-red-600">{results.error.message}</p>}

      {results.isSuccess && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <ResultList results={list} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white">
            {selected ? (
              // new key per post, so the text box starts with that post's draft
              <ResultDetails key={selected.id} result={selected} onDone={() => setSelectedId(null)} />
            ) : (
              <p className="p-6 text-sm text-zinc-500">
                {tab === "pending_review"
                  ? "Nothing to review. Run a new search to find conversations."
                  : "Nothing was filtered out."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
