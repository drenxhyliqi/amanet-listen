"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Tag } from "@/components/review/result-list";
import { api, formatDate, type ReviewEntry, type Search } from "@/lib/api";
import { cn } from "@/lib/utils";

const LIFE_EVENTS: Record<string, string> = {
  new_baby: "New baby",
  new_home: "New home",
  new_business: "New business",
  loss_of_parent: "Loss of a parent",
};

type Tab = "decisions" | "searches";

export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>("decisions");

  return (
    <div className="max-w-4xl space-y-4 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Every decision, with who made it and the exact reply, plus every past search.
        </p>
      </div>

      <div className="inline-flex rounded-lg bg-zinc-100 p-1 text-sm">
        {(["decisions", "searches"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn("rounded-md px-3 py-1.5", tab === t ? "bg-white font-medium shadow-sm" : "text-zinc-600")}
          >
            {t === "decisions" ? "Decisions" : "Searches"}
          </button>
        ))}
      </div>

      {tab === "decisions" ? <Decisions /> : <Searches />}
    </div>
  );
}

function Decisions() {
  const reviews = useQuery({ queryKey: ["reviews"], queryFn: () => api<ReviewEntry[]>("/reviews") });

  if (reviews.isPending) return <p className="text-sm text-zinc-500">Loading…</p>;
  if (reviews.isError) return <p className="text-sm text-red-600">{reviews.error.message}</p>;
  if (reviews.data.length === 0) {
    return <p className="text-sm text-zinc-500">No decisions yet. Approved and skipped posts appear here.</p>;
  }

  return (
    <ul className="space-y-3">
      {reviews.data.map((review) => (
        <li key={review.id} className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Tag tone={review.action === "approved" ? "green" : "zinc"}>
              {review.action === "approved" ? "Approved" : "Skipped"}
            </Tag>
            {review.was_edited && <Tag tone="amber">Edited</Tag>}
            <span>
              by {review.reviewer} · {formatDate(review.created_at)}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-zinc-500">
              @{review.author_handle} on {review.platform === "x" ? "X" : "Bluesky"} ·{" "}
              <a href={review.post_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                View post <ExternalLink className="size-3" />
              </a>
            </p>
            <p className="line-clamp-2 text-sm text-zinc-700">{review.post_text}</p>
          </div>

          {review.final_text && (
            <div className="rounded-md bg-zinc-50 p-3">
              <p className="text-xs font-medium text-zinc-500">Reply</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{review.final_text}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Searches() {
  const searches = useQuery({ queryKey: ["searches"], queryFn: () => api<Search[]>("/searches") });

  if (searches.isPending) return <p className="text-sm text-zinc-500">Loading…</p>;
  if (searches.isError) return <p className="text-sm text-red-600">{searches.error.message}</p>;
  if (searches.data.length === 0) {
    return <p className="text-sm text-zinc-500">No searches yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {searches.data.map((search) => (
        <li key={search.id} className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium">{search.name}</p>
            <Tag tone={search.status === "done" ? "green" : search.status === "failed" ? "red" : "amber"}>
              {search.status}
            </Tag>
          </div>
          <p className="text-sm text-zinc-600">{search.keywords.join(", ")}</p>
          <p className="text-xs text-zinc-500">
            {LIFE_EVENTS[search.life_event] ?? search.life_event} ·{" "}
            {search.platforms.map((p) => (p === "x" ? "X" : "Bluesky")).join(", ")} ·{" "}
            {formatDate(search.created_at)}
          </p>
          <p className="text-xs text-zinc-500">
            {search.found_count} found · {search.checked_count} checked · {search.matched_count} matches
          </p>
          {search.error && <p className="text-xs text-amber-700">Note: {search.error}</p>}
          <Link href={`/review?search=${search.id}`} className="inline-block text-sm text-emerald-700 hover:underline">
            Open in review queue →
          </Link>
        </li>
      ))}
    </ul>
  );
}
