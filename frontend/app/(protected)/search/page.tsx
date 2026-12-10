"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { KeywordInput } from "@/components/keywords-input";
import { PhraseSuggestions } from "@/components/phrase-suggestions";
import { SearchProgress } from "@/components/search-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, type Search } from "@/lib/api";
import { cn } from "@/lib/utils";

const LIFE_EVENTS = [
  { value: "new_baby", label: "New baby" },
  { value: "new_home", label: "New home" },
  { value: "new_business", label: "New business" },
  { value: "loss_of_parent", label: "Loss of a parent", sensitive: true },
];

const PLATFORMS = [
  { value: "bluesky", label: "Bluesky", note: "Official API · free", available: true },
  { value: "x", label: "X", note: "Official API · paid per post", available: true },
  { value: "reddit", label: "Reddit", note: "Requires a partnership", available: false },
  { value: "linkedin", label: "LinkedIn", note: "No public search API", available: false },
];

export default function SearchPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [lifeEvent, setLifeEvent] = useState("new_baby");
  const [platforms, setPlatforms] = useState<string[]>(["bluesky"]); // X costs money, so it's opt in
  const [searchId, setSearchId] = useState<number | null>(null);

  const start = useMutation({
    mutationFn: () =>
      api<Search>("/searches", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim() || keywords.join(", "), // name is optional, fall back to the keywords
          keywords,
          life_event: lifeEvent,
          platforms,
        }),
      }),
    onSuccess: (search) => {
      queryClient.setQueryData(["search", search.id], search); // show running right away
      setSearchId(search.id);
    },
  });

  function togglePlatform(value: string) {
    setPlatforms((current) =>
      current.includes(value) ? current.filter((p) => p !== value) : [...current, value],
    );
  }

  const canStart = keywords.length > 0 && platforms.length > 0 && !start.isPending;

  return (
    <div className="max-w-3xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Find conversations</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Enter keywords or hashtags. We&apos;ll find public posts and draft a reply for you to review.
        </p>
      </div>

      <form
        className="space-y-6 rounded-lg border border-zinc-200 bg-white p-4 md:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (canStart) start.mutate();
        }}
      >
        <section className="space-y-2">
          <label className="text-sm font-medium" htmlFor="search-name">
            Search name <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <Input
            id="search-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. New parents – December"
          />
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium">Life event</p>
          <div className="flex flex-wrap gap-2">
            {LIFE_EVENTS.map((event) => (
              <button
                key={event.value}
                type="button"
                onClick={() => setLifeEvent(event.value)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                  lifeEvent === event.value
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50",
                )}
              >
                {event.label}
                {event.sensitive && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                    Sensitive
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium">Keywords and hashtags</p>
          <KeywordInput value={keywords} onChange={setKeywords} />
          <p className="text-xs text-zinc-500">Press Enter to add.</p>
          <PhraseSuggestions lifeEvent={lifeEvent} keywords={keywords} onChange={setKeywords} />
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium">Platforms</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {PLATFORMS.map((platform) => {
              const selected = platforms.includes(platform.value);
              return (
                <button
                  key={platform.value}
                  type="button"
                  disabled={!platform.available}
                  onClick={() => togglePlatform(platform.value)}
                  className={cn(
                    "rounded-lg border p-3 text-left",
                    !platform.available && "cursor-not-allowed opacity-50",
                    selected ? "border-emerald-600 bg-emerald-50" : "border-zinc-200 bg-white",
                  )}
                >
                  <p className="text-sm font-medium">{platform.label}</p>
                  <p className="text-xs text-zinc-500">{platform.note}</p>
                </button>
              );
            })}
          </div>
        </section>

        {start.isError && <p className="text-sm text-red-600">{start.error.message}</p>}

        <div className="flex justify-end">
          <Button type="submit" disabled={!canStart}>
            {start.isPending ? "Starting…" : "Find conversations"}
          </Button>
        </div>
      </form>

      {searchId !== null && <SearchProgress searchId={searchId} />}
    </div>
  );
}
