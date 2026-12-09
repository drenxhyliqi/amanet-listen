"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, timeAgo, type Draft, type Result } from "@/lib/api";

type Props = { result: Result; onDone: () => void };

export function ResultDetails({ result, onDone }: Props) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(result.draft?.text ?? "");
  const [draftId, setDraftId] = useState<number | null>(result.draft?.id ?? null);
  const [copyMessage, setCopyMessage] = useState("");

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["results"] });

  const regenerate = useMutation({
    mutationFn: () => api<Draft>(`/results/${result.id}/regenerate`, { method: "POST" }),
    onSuccess: (draft) => {
      setText(draft.text);
      setDraftId(draft.id);
    },
  });

  const skip = useMutation({
    mutationFn: () => api<Result>(`/results/${result.id}/skip`, { method: "POST" }),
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
        setCopyMessage("Approved and copied. Open the post and paste your reply.");
      } catch {
        setCopyMessage("Approved. Copy the reply below by hand, then open the post.");
      }
    },
  });

  const busy = regenerate.isPending || skip.isPending || approve.isPending;
  const error = regenerate.error ?? skip.error ?? approve.error;
  const readOnly = result.status !== "pending_review"; // like posts in the Filtered out tab

  if (approve.isSuccess) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm font-medium text-emerald-700">{copyMessage}</p>
        <p className="whitespace-pre-wrap rounded-md bg-zinc-50 p-3 text-sm">{text.trim()}</p>
        <div className="flex flex-wrap gap-2">
          <a href={result.post.url} target="_blank" rel="noreferrer" className={buttonVariants()}>
            Open the post <ExternalLink className="size-4" />
          </a>
          <Button
            variant="outline"
            onClick={() => {
              refresh();
              onDone();
            }}
          >
            Next post
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-6">
      {result.sensitive && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Sensitive topic. The reply offers support only, with no mention of products or services.
        </div>
      )}
      {result.already_contacted && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          This person was already contacted, so approving is blocked.
        </div>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-medium">{result.author.display_name ?? `@${result.author.handle}`}</span>
          <span className="text-xs text-zinc-500">
            @{result.author.handle} · {timeAgo(result.post.posted_at)}
          </span>
        </div>
        <p className="whitespace-pre-wrap rounded-md bg-zinc-50 p-3 text-sm">{result.post.text}</p>
        <a
          href={result.post.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-emerald-700 hover:underline"
        >
          View original post <ExternalLink className="size-3.5" />
        </a>
      </section>

      <section className="space-y-1">
        <p className="text-sm font-medium">{readOnly ? "Why it was filtered out" : "Why it was picked"}</p>
        <p className="text-sm text-zinc-600">{result.filter_reason ?? result.reason ?? "No reason recorded."}</p>
        {readOnly && result.reason && <p className="text-xs text-zinc-500">AI note: {result.reason}</p>}
      </section>

      {!readOnly && (
        <section className="space-y-2">
          <p className="text-sm font-medium">Suggested reply</p>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="No draft yet. Write your own, or regenerate."
          />
          {error && <p className="text-sm text-red-600">{error.message}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => regenerate.mutate()} disabled={busy}>
              {regenerate.isPending ? "Writing…" : "Regenerate"}
            </Button>
            <Button variant="outline" onClick={() => skip.mutate()} disabled={busy}>
              Skip
            </Button>
            <Button
              className="ml-auto"
              onClick={() => approve.mutate()}
              disabled={busy || !text.trim() || result.already_contacted}
            >
              Approve &amp; copy
            </Button>
          </div>
          <p className="text-xs text-zinc-500">Nothing is sent automatically. You post the reply yourself.</p>
        </section>
      )}
    </div>
  );
}
