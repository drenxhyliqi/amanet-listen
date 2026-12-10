"use client";

import { useQuery } from "@tanstack/react-query";
import { Clock, FilterX, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  api,
  initials,
  LIFE_EVENT_LABELS,
  resultsQuery,
  timeAgo,
  type Result,
  type Search,
} from "@/lib/api";
import { PlainSelect } from "@/components/plain-select";
import { cn } from "@/lib/utils";

export const PLATFORM_LABELS: Record<string, string> = {
  bluesky: "Bluesky",
  x: "X",
};

// Three bars for a high match, two for medium, like a signal icon. Labels, not percentages.
export function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tint/10 text-sm font-medium">
      {initials(name)}
    </span>
  );
}

export function Relevance({ match }: { match: Result["match"] }) {
  if (!match) return <span className="text-faint">–</span>;
  const high = match === "high";
  const filled = high ? 3 : 2;
  return (
    <span
      className={cn(
        "flex items-center gap-2",
        high ? "text-brand-text" : "text-amber-600 dark:text-amber-400",
      )}
    >
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-1 rounded-sm",
              bar <= filled ? "bg-current" : "bg-tint/15",
            )}
            style={{ height: 4 + bar * 3 }}
          />
        ))}
      </span>
      {high ? "High" : "Medium"}
    </span>
  );
}

// Just a colored icon, the label shows on hover and for screen readers.
export function Status({ result }: { result: Result }) {
  const {
    icon: Icon,
    label,
    color,
  } = result.status === "filtered_out"
    ? { icon: FilterX, label: "Filtered out", color: "text-subtle" }
    : result.already_contacted
      ? {
          icon: UserCheck,
          label: "Already contacted",
          color: "text-sky-600 dark:text-sky-400",
        }
      : {
          icon: Clock,
          label: "Pending review",
          color: "text-amber-600 dark:text-amber-400",
        };
  return (
    <span
      title={label}
      aria-label={label}
      role="img"
      className={cn("inline-flex", color)}
    >
      <Icon className="size-5" />
    </span>
  );
}

export function ConversationsTable() {
  const router = useRouter();
  const [status, setStatus] = useState("pending_review");
  const [searchId, setSearchId] = useState<string | null>(null);

  const results = useQuery(resultsQuery(status, searchId));
  const searches = useQuery({
    queryKey: ["searches"],
    queryFn: () => api<Search[]>("/searches"),
  });

  // Results don't carry their life event, the search they came from does.
  const lifeEventOf = new Map(searches.data?.map((s) => [s.id, s.life_event]));
  const rows = results.data ?? [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 border-b border-tint/10 pb-6">
        <PlainSelect
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10"
          aria-label="Status"
        >
          <option value="pending_review">Pending review</option>
          <option value="filtered_out">Filtered out</option>
        </PlainSelect>
        <PlainSelect
          value={searchId ?? ""}
          onChange={(e) => setSearchId(e.target.value || null)}
          className="h-10 max-w-64"
          aria-label="Search"
        >
          <option value="">All searches</option>
          {searches.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </PlainSelect>
        {(status !== "pending_review" || searchId) && (
          <button
            type="button"
            onClick={() => {
              setStatus("pending_review");
              setSearchId(null);
            }}
            className="px-2 text-sm text-soft hover:text-strong"
          >
            Reset
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 pt-2">
        <h2 className="text-lg font-semibold">Conversations</h2>
        <span className="rounded-md bg-tint/10 px-1.5 text-xs text-body">
          {rows.length}
        </span>
        <span className="ml-auto text-sm text-subtle">Most recent first</span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-tint/10">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-tint/[0.03] text-soft">
            <tr>
              <th className="px-4 py-3 font-normal">Author</th>
              <th className="px-4 py-3 font-normal">Conversation</th>
              <th className="px-4 py-3 font-normal">Topic</th>
              <th className="px-4 py-3 font-normal">Relevance</th>
              <th className="px-4 py-3 font-normal">Posted</th>
              <th className="px-4 py-3 font-normal">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-tint/5">
            {results.isPending && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-subtle">
                  Loading conversations…
                </td>
              </tr>
            )}
            {!results.isPending && rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-subtle">
                  No conversations here yet. Run a search above to find some.
                </td>
              </tr>
            )}
            {rows.map((result) => {
              const name = result.author.display_name || result.author.handle;
              const lifeEvent = lifeEventOf.get(result.search_id);
              return (
                <tr
                  key={result.id}
                  onClick={() =>
                    router.push(`/review?search=${result.search_id}`)
                  }
                  className="cursor-pointer align-middle hover:bg-tint/[0.03]"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={name} />
                      <div className="min-w-0">
                        <p className="max-w-48 truncate text-base font-medium">
                          {name}
                        </p>
                        <p className="text-sm text-subtle">
                          {PLATFORM_LABELS[result.post.platform] ??
                            result.post.platform}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-md px-4 py-4">
                    <p className="line-clamp-2 text-body">{result.post.text}</p>
                    <p className="mt-1 line-clamp-1 text-xs text-subtle">
                      {result.reason ?? result.filter_reason}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    {lifeEvent && (
                      <span className="rounded-md border border-tint/10 px-2 py-1 text-xs whitespace-nowrap text-body">
                        {LIFE_EVENT_LABELS[lifeEvent] ?? lifeEvent}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-body">
                    <Relevance match={result.match} />
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-soft">
                    {timeAgo(result.post.posted_at)}
                  </td>
                  <td className="px-4 py-4">
                    <Status result={result} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
