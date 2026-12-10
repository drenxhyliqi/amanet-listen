"use client";

import {
  Avatar,
  PLATFORM_LABELS,
  Relevance,
  Status,
} from "@/components/conversations-table";
import { timeAgo, type Result } from "@/lib/api";
import { cn } from "@/lib/utils";

const TONES = {
  green: "border-emerald-500/30 text-emerald-700 dark:text-emerald-400",
  amber: "border-amber-500/30 text-amber-600 dark:text-amber-400",
  red: "border-red-500/30 text-red-700 dark:text-red-300",
  zinc: "border-tint/10 text-soft",
};

export function Tag({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("rounded-md border px-2 py-0.5 text-xs", TONES[tone])}>
      {children}
    </span>
  );
}

type Props = {
  results: Result[];
  selectedId: number | null;
  onSelect: (id: number) => void;
};

export function ResultList({ results, selectedId, onSelect }: Props) {
  if (results.length === 0) {
    return <p className="p-6 text-sm text-subtle">Nothing here yet.</p>;
  }

  return (
    <ul className="divide-y divide-tint/5">
      {results.map((result) => {
        const name = result.author.display_name || result.author.handle;
        return (
          <li key={result.id}>
            <button
              type="button"
              onClick={() => onSelect(result.id)}
              className={cn(
                "flex w-full gap-3 p-4 text-left hover:bg-tint/[0.03]",
                result.id === selectedId && "bg-tint/[0.06]",
              )}
            >
              <Avatar name={name} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-base font-medium">{name}</span>
                  <span className="ml-auto shrink-0">
                    <Status result={result} />
                  </span>
                </div>
                <p className="text-sm text-subtle">
                  {PLATFORM_LABELS[result.post.platform] ??
                    result.post.platform}{" "}
                  · {timeAgo(result.post.posted_at)}
                </p>
                <p className="line-clamp-2 text-sm text-body">
                  {result.post.text}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                  {result.match && <Relevance match={result.match} />}
                  {result.filter_reason && (
                    <Tag tone="zinc">{result.filter_reason}</Tag>
                  )}
                </div>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
