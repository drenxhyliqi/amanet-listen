"use client";

import { X as RemoveIcon } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";

type Props = { value: string[]; onChange: (keywords: string[]) => void };

export function KeywordInput({ value, onChange }: Props) {
  const [draft, setDraft] = useState(""); // what's being typed, before Enter

  function add() {
    const keyword = draft.trim();
    if (keyword && !value.includes(keyword) && value.length < 10) {
      onChange([...value, keyword]);
    }
    setDraft("");
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 bg-white p-2">
      {value.map((keyword) => (
        <span key={keyword} className="flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 text-sm">
          {keyword}
          <button
            type="button"
            onClick={() => onChange(value.filter((k) => k !== keyword))}
            aria-label={`Remove ${keyword}`}
            className="text-zinc-500 hover:text-zinc-900"
          >
            <RemoveIcon className="size-3.5" />
          </button>
        </span>
      ))}
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault(); // Enter adds a keyword instead of submitting the form
            add();
          }
        }}
        onBlur={add} // also add when the user clicks away
        placeholder={value.length ? "Add another…" : "e.g. newborn, new baby, #newbaby"}
        aria-label="Add keyword"
        className="h-8 min-w-40 flex-1 border-0 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}