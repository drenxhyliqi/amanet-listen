"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, EyeOff, Sparkles } from "lucide-react";
import { useState } from "react";

import {
  Avatar,
  PLATFORM_LABELS,
  Relevance,
} from "@/components/conversations-table";
import { api, timeAgo, type Draft, type Result } from "@/lib/api";
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from "@/lib/styles";

type Props = { result: Result; onDone: () => void };

export function ResultDetails({ result, onDone }: Props) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(result.draft?.text ?? "");
  const [draftId, setDraftId] = useState<number | null>(
    result.draft?.id ?? null,
  );
  const [copyMessage, setCopyMessage] = useState("");

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["results"] });

  const regenerate = useMutation({
    mutationFn: () =>
      api<Draft>(`/results/${result.id}/regenerate`, { method: "POST" }),
    onSuccess: (draft) => {
      setText(draft.text);
      setDraftId(draft.id);
    },
  });

  const skip = useMutation({
    mutationFn: () =>
      api<Result>(`/results/${result.id}/skip`, { method: "POST" }),
    onSuccess: () => {
      refresh();
      onDone();
    },
  });

  const approve = useMutation({
    mutationFn: () =>
      api<Result>(`/results/${result.id}/approve`, {
        method: "POST",
        body: JSON.stringify({ draft_id: draftId, final_text: text }),
      }),
    onSuccess: async () => {
      // Approve first, copy after, so nothing leaves the tool without a record.
      try {
        await navigator.clipboard.writeText(text.trim());
        setCopyMessage(
          "Approved and copied. Open the post and paste your reply.",
        );
      } catch {
        setCopyMessage(
          "Approved. Copy the reply below by hand, then open the post.",
        );
      }
    },
  });

  const busy = regenerate.isPending || skip.isPending || approve.isPending;
  const error = regenerate.error ?? skip.error ?? approve.error;
  const readOnly = result.status !== "pending_review"; // like posts in the Filtered out tab
  const name = result.author.display_name || result.author.handle;

  if (approve.isSuccess) {
    return (
      <div className="space-y-5 p-6">
        <p className="flex items-center gap-2 text-sm font-medium text-brand-text">
          <Check className="size-4" />
          {copyMessage}
        </p>
        <p className="rounded-lg border border-tint/10 bg-surface p-4 text-sm whitespace-pre-wrap">
          {text.trim()}
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={result.post.url}
            target="_blank"
            rel="noreferrer"
            className={BUTTON_PRIMARY}
          >
            Open the post <ExternalLink className="size-4" />
          </a>
          <button
            type="button"
            className={BUTTON_SECONDARY}
            onClick={() => {
              refresh();
              onDone();
            }}
          >
            Next post
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {result.already_contacted && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          This person was already contacted, so approving is blocked.
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <Avatar name={name} />
          <div className="min-w-0">
            <p className="truncate text-base font-medium">{name}</p>
            <p className="text-sm text-subtle">
              @{result.author.handle} ·{" "}
              {PLATFORM_LABELS[result.post.platform] ?? result.post.platform} ·{" "}
              {timeAgo(result.post.posted_at)}
            </p>
          </div>
          {result.match && (
            <span className="ml-auto text-sm">
              <Relevance match={result.match} />
            </span>
          )}
        </div>
        <p className="rounded-lg border border-tint/10 bg-surface p-4 text-sm whitespace-pre-wrap">
          {result.post.text}
        </p>
        <a
          href={result.post.url}
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex w-fit items-center gap-1.5 text-sm font-medium text-brand-text underline-offset-4 hover:underline"
        >
          View original post <ExternalLink className="size-3.5" />
        </a>
      </section>

      <section className="space-y-1">
        <p className="text-sm font-medium">
          {readOnly ? "Why it was filtered out" : "Why it was picked"}
        </p>
        <p className="text-sm text-soft">
          {result.filter_reason ?? result.reason ?? "No reason recorded."}
        </p>
        {readOnly && result.reason && (
          <p className="text-xs text-subtle">AI note: {result.reason}</p>
        )}
      </section>

      {!readOnly && (
        <section className="space-y-3">
          <p className="text-sm font-medium">Suggested reply</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="No draft yet. Write your own, or regenerate."
            className="w-full resize-y rounded-lg border border-tint/10 bg-surface p-4 text-sm text-strong outline-none placeholder:text-subtle focus:border-brand"
          />
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {error.message}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={BUTTON_SECONDARY}
              onClick={() => regenerate.mutate()}
              disabled={busy}
            >
              <Sparkles
                className={
                  regenerate.isPending ? "size-4 animate-pulse" : "size-4"
                }
              />
              {regenerate.isPending ? "Writing…" : "Regenerate"}
            </button>
            <button
              type="button"
              className={BUTTON_SECONDARY}
              onClick={() => skip.mutate()}
              disabled={busy}
              title="Remove this post from the queue. It is kept in History as skipped."
            >
              <EyeOff className="size-4" />
              Hide
            </button>
            <button
              type="button"
              className={`${BUTTON_PRIMARY} ml-auto`}
              onClick={() => approve.mutate()}
              disabled={busy || !text.trim() || result.already_contacted}
            >
              <Copy className="size-4" />
              Approve &amp; copy
            </button>
          </div>
          <p className="text-xs text-subtle">
            Nothing is sent automatically. You post the reply yourself. Hidden
            posts leave the queue and stay in History as skipped.
          </p>
        </section>
      )}
    </div>
  );
}
