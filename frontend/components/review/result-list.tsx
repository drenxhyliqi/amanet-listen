"use client";

import { timeAgo, type Result } from "@/lib/api";
import { cn } from "@/lib/utils";

const TONES = {
  green: "border-emerald-200 text-emerald-700",
  amber: "border-amber-200 text-amber-700",
  red: "border-red-200 text-red-700",
  zinc: "border-zinc-200 text-zinc-600",
};

export function Tag({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn("rounded-full border px-2 py-0.5 text-xs", TONES[tone])}>{children}</span>;
}

type Props = { results: Result[]; selectedId: number | null; onSelect: (id: number) => void };

export function ResultList({ results, selectedId, onSelect }: Props) {
  if (results.length === 0) {
    return <p className="p-6 text-sm text-zinc-500">Nothing here yet.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-100">
      {results.map((result) => (
        <li key={result.id}>
          <button
            type="button"
            onClick={() => onSelect(result.id)}
            className={cn("w-full p-4 text-left hover:bg-zinc-50", result.id === selectedId && "bg-zinc-100")}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
              <span className="truncate font-medium text-zinc-900">@{result.author.handle}</span>
              <span className="shrink-0">
                {result.post.platform === "x" ? "X" : "Bluesky"} · {timeAgo(result.post.posted_at)}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-zinc-700">{result.post.text}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {result.match && (
                <Tag tone={result.match === "high" ? "green" : "amber"}>
                  {result.match === "high" ? "High match" : "Medium match"}
                </Tag>
              )}
              {result.sensitive && <Tag tone="amber">Sensitive</Tag>}
              {result.already_contacted && <Tag tone="red">Already contacted</Tag>}
              {result.filter_reason && <Tag tone="zinc">{result.filter_reason}</Tag>}
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
