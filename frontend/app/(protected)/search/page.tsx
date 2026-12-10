"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Search as SearchIcon } from "lucide-react";
import { useState } from "react";

import { ConversationsTable } from "@/components/conversations-table";
import { KeywordInput } from "@/components/keywords-input";
import { PlainSelect } from "@/components/plain-select";
import { PhraseSuggestions } from "@/components/phrase-suggestions";
import { SearchProgress } from "@/components/search-progress";
import { api, LIFE_EVENT_LABELS, type Search } from "@/lib/api";
import { BUTTON_PRIMARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

// X costs money per post, so Bluesky alone is the default.
const PLATFORM_OPTIONS = [
  { value: "bluesky", label: "Bluesky", platforms: ["bluesky"] },
  { value: "x", label: "X", platforms: ["x"] },
  { value: "both", label: "Bluesky and X", platforms: ["bluesky", "x"] },
];

export default function DiscoverPage() {
  const queryClient = useQueryClient();
  const [keywords, setKeywords] = useState<string[]>([]);
  const [lifeEvent, setLifeEvent] = useState("new_baby");
  const [platformOption, setPlatformOption] = useState("bluesky");
  const [searchId, setSearchId] = useState<number | null>(null);

  const platforms = PLATFORM_OPTIONS.find((o) => o.value === platformOption)
    ?.platforms ?? ["bluesky"];

  const start = useMutation({
    mutationFn: () =>
      api<Search>("/searches", {
        method: "POST",
        body: JSON.stringify({
          name: keywords.join(", "), // the keywords make a good enough name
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

  const canStart = keywords.length > 0 && !start.isPending;

  return (
    <div className="space-y-8 p-4 md:p-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Discover Conversations
        </h1>
        <p className="text-soft">
          Find public posts where people share big life news, with a reply ready
          for each.
        </p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canStart) start.mutate();
        }}
      >
        <div
          className="flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Life event"
        >
          {Object.entries(LIFE_EVENT_LABELS).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={lifeEvent === value}
              onClick={() => setLifeEvent(value)}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm",
                lifeEvent === value
                  ? "border-strong bg-strong text-page"
                  : "border-tint/10 text-body hover:bg-tint/5",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row">
          <KeywordInput value={keywords} onChange={setKeywords} />
          <PlainSelect
            value={platformOption}
            onChange={(e) => setPlatformOption(e.target.value)}
            aria-label="Platforms"
            className="h-12 lg:w-44"
          >
            {PLATFORM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </PlainSelect>
          <button
            type="submit"
            disabled={!canStart}
            className={cn(BUTTON_PRIMARY, "h-12")}
          >
            <SearchIcon className="size-4" />
            {start.isPending ? "Starting…" : "Search conversations"}
          </button>
        </div>

        <PhraseSuggestions
          lifeEvent={lifeEvent}
          keywords={keywords}
          onChange={setKeywords}
        />

        {platformOption !== "bluesky" && (
          <p className="text-xs text-subtle">
            X is paid per post, so each X search is capped.
          </p>
        )}
        {start.isError && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {start.error.message}
          </p>
        )}
      </form>

      {searchId !== null && <SearchProgress searchId={searchId} />}

      <ConversationsTable />
    </div>
  );
}
