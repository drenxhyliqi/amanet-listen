"use client";

import { X as RemoveIcon, Search } from "lucide-react";
import { useState } from "react";

type Props = { value: string[]; onChange: (keywords: string[]) => void };

export function KeywordInput({ value, onChange }: Props) {
  const [draft, setDraft] = useState(""); // what's typed before Enter

  function add() {
    const keyword = draft.trim();
    if (keyword && !value.includes(keyword) && value.length < 10) {
      onChange([...value, keyword]);
    }
    setDraft("");
  }

  return (
    <div className="flex min-h-12 flex-1 flex-wrap items-center gap-2 rounded-lg border border-tint/10 bg-surface px-3 py-1.5 focus-within:border-brand">
      <Search className="size-4 shrink-0 text-subtle" />
      {value.map((keyword) => (
        <span
          key={keyword}
          className="flex items-center gap-1 rounded-md bg-tint/10 px-2 py-1 text-sm"
        >
          {keyword}
          <button
            type="button"
            onClick={() => onChange(value.filter((k) => k !== keyword))}
            aria-label={`Remove ${keyword}`}
            className="text-soft hover:text-strong"
          >
            <RemoveIcon className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault(); // Enter adds a keyword instead of submitting the form
            add();
          }
          // Backspace on an empty box removes the last keyword
          if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={add} // also add when the user clicks away
        placeholder={
          value.length
            ? "Add another…"
            : "Type a phrase or #hashtag and press Enter"
        }
        aria-label="Add keyword"
        className="h-8 min-w-48 flex-1 bg-transparent text-sm text-strong outline-none placeholder:text-subtle"
      />
    </div>
  );
}
