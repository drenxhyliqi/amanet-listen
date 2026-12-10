"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  ExternalLink,
  Pencil,
  SkipForward,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Avatar, PLATFORM_LABELS } from "@/components/conversations-table";
import { PlainSelect } from "@/components/plain-select";
import {
  api,
  formatDate,
  LIFE_EVENT_LABELS,
  type ReviewEntry,
  type Search,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type View = "decisions" | "searches";

const TH = "px-4 py-3 font-normal";
const TD = "px-4 py-4";

// A colored icon with its label on hover, same as the status column on Discover.
function IconLabel({
  icon: Icon,
  label,
  color,
}: {
  icon: React.ElementType;
  label: string;
  color: string;
}) {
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

function Message({ children }: { children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={6} className="px-4 py-10 text-center text-subtle">
        {children}
      </td>
    </tr>
  );
}

export default function HistoryPage() {
  const [view, setView] = useState<View>("decisions");
  const [action, setAction] = useState(""); // empty means approved and skipped

  const reviews = useQuery({
    queryKey: ["reviews", action],
    queryFn: () =>
      api<ReviewEntry[]>(`/reviews${action ? `?action=${action}` : ""}`),
  });
  const searches = useQuery({
    queryKey: ["searches"],
    queryFn: () => api<Search[]>("/searches"),
  });

  const count =
    view === "decisions" ? reviews.data?.length : searches.data?.length;

  return (
    <div className="space-y-8 p-4 md:p-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">History</h1>
        <p className="text-soft">
          Every decision, with who made it and the exact reply, plus every past
          search.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-tint/10 pb-6">
        <PlainSelect
          value={view}
          onChange={(e) => setView(e.target.value as View)}
          aria-label="Show"
          className="h-10"
        >
          <option value="decisions">Decisions</option>
          <option value="searches">Searches</option>
        </PlainSelect>
        {view === "decisions" && (
          <PlainSelect
            value={action}
            onChange={(e) => setAction(e.target.value)}
            aria-label="Decision"
            className="h-10"
          >
            <option value="">All decisions</option>
            <option value="approved">Approved</option>
            <option value="skipped">Skipped</option>
          </PlainSelect>
        )}
        {(view !== "decisions" || action) && (
          <button
            type="button"
            onClick={() => {
              setView("decisions");
              setAction("");
            }}
            className="px-2 text-sm text-soft hover:text-strong"
          >
            Reset
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold">
          {view === "decisions" ? "Decisions" : "Searches"}
        </h2>
        <span className="rounded-md bg-tint/10 px-1.5 text-xs text-body">
          {count ?? 0}
        </span>
        <span className="ml-auto text-sm text-subtle">Most recent first</span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-tint/10">
        {view === "decisions" ? (
          <DecisionsTable query={reviews} />
        ) : (
          <SearchesTable query={searches} />
        )}
      </div>
    </div>
  );
}

function DecisionsTable({
  query,
}: {
  query: ReturnType<typeof useQuery<ReviewEntry[]>>;
}) {
  return (
    <table className="w-full min-w-[900px] text-left text-sm">
      <thead className="bg-tint/[0.03] text-soft">
        <tr>
          <th className={TH}>Author</th>
          <th className={TH}>Post</th>
          <th className={TH}>Reply</th>
          <th className={TH}>Reviewer</th>
          <th className={TH}>Date</th>
          <th className={TH}>Decision</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-tint/5">
        {query.isPending && <Message>Loading decisions…</Message>}
        {query.isError && <Message>{query.error.message}</Message>}
        {query.data?.length === 0 && (
          <Message>
            No decisions yet. Approved and skipped posts appear here.
          </Message>
        )}
        {query.data?.map((review) => (
          <tr key={review.id} className="align-middle">
            <td className={TD}>
              <div className="flex items-center gap-3">
                <Avatar name={review.author_handle} />
                <div className="min-w-0">
                  <p className="max-w-44 truncate text-base font-medium">
                    @{review.author_handle}
                  </p>
                  <p className="text-sm text-subtle">
                    {PLATFORM_LABELS[review.platform] ?? review.platform}
                  </p>
                </div>
              </div>
            </td>
            <td className={cn(TD, "max-w-sm")}>
              <p className="line-clamp-2 text-body">{review.post_text}</p>
              <a
                href={review.post_url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-text underline-offset-4 hover:underline"
              >
                View original post <ExternalLink className="size-3" />
              </a>
            </td>
            <td className={cn(TD, "max-w-sm")}>
              {review.final_text ? (
                <p className="line-clamp-3 text-body">{review.final_text}</p>
              ) : (
                <span className="text-faint">–</span>
              )}
            </td>
            <td className={cn(TD, "whitespace-nowrap text-body")}>
              {review.reviewer}
            </td>
            <td className={cn(TD, "whitespace-nowrap text-soft")}>
              {formatDate(review.created_at)}
            </td>
            <td className={TD}>
              <span className="flex items-center gap-2">
                {review.action === "approved" ? (
                  <IconLabel
                    icon={CircleCheck}
                    label="Approved"
                    color="text-brand-text"
                  />
                ) : (
                  <IconLabel
                    icon={SkipForward}
                    label="Skipped"
                    color="text-subtle"
                  />
                )}
                {review.was_edited && (
                  <IconLabel
                    icon={Pencil}
                    label="Edited before approving"
                    color="text-soft"
                  />
                )}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SearchesTable({
  query,
}: {
  query: ReturnType<typeof useQuery<Search[]>>;
}) {
  const router = useRouter();
  return (
    <table className="w-full min-w-[900px] text-left text-sm">
      <thead className="bg-tint/[0.03] text-soft">
        <tr>
          <th className={TH}>Search</th>
          <th className={TH}>Topic</th>
          <th className={TH}>Platforms</th>
          <th className={TH}>Results</th>
          <th className={TH}>Date</th>
          <th className={TH}>Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-tint/5">
        {query.isPending && <Message>Loading searches…</Message>}
        {query.isError && <Message>{query.error.message}</Message>}
        {query.data?.length === 0 && <Message>No searches yet.</Message>}
        {query.data?.map((search) => (
          <tr
            key={search.id}
            onClick={() => router.push(`/review?search=${search.id}`)}
            className="cursor-pointer align-middle hover:bg-tint/[0.03]"
            title="Open in the review queue"
          >
            <td className={cn(TD, "max-w-sm")}>
              <p className="truncate text-base font-medium">{search.name}</p>
              {/* new searches are named after their keywords, so only show them when the name differs */}
              {search.name !== search.keywords.join(", ") && (
                <p className="truncate text-sm text-subtle">
                  {search.keywords.join(", ")}
                </p>
              )}
            </td>
            <td className={TD}>
              <span className="rounded-md border border-tint/10 px-2 py-1 text-xs whitespace-nowrap text-body">
                {LIFE_EVENT_LABELS[search.life_event] ?? search.life_event}
              </span>
            </td>
            <td className={cn(TD, "text-body")}>
              {search.platforms.map((p) => PLATFORM_LABELS[p] ?? p).join(", ")}
            </td>
            <td className={cn(TD, "whitespace-nowrap text-body")}>
              <span className="font-medium text-brand-text">
                {search.matched_count}
              </span>{" "}
              of {search.found_count} found
            </td>
            <td className={cn(TD, "whitespace-nowrap text-soft")}>
              {formatDate(search.created_at)}
            </td>
            <td className={TD}>
              {search.status === "running" ? (
                <IconLabel
                  icon={Clock}
                  label="Running"
                  color="text-amber-600 dark:text-amber-400"
                />
              ) : search.status === "failed" ? (
                <IconLabel
                  icon={CircleAlert}
                  label={`Failed: ${search.error ?? "unknown error"}`}
                  color="text-red-600 dark:text-red-400"
                />
              ) : (
                <IconLabel
                  icon={search.error ? CircleAlert : CircleCheck}
                  // done, but one platform may have failed, like X without credit
                  label={
                    search.error ? `Done, with a note: ${search.error}` : "Done"
                  }
                  color={
                    search.error
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-brand-text"
                  }
                />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
