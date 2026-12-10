"use client";

import { Plus } from "lucide-react";

// First-person phrases find real people far better than hashtags, see docs/research.md.
// Hashtags like #newbusiness are mostly used by brands, so they're left out on purpose.
const PHRASES: Record<string, string[]> = {
  new_baby: [
    "I gave birth",
    "our baby was born",
    "our son was born",
    "our daughter was born",
    "welcomed our son",
    "welcomed our daughter",
    "we're having a baby",
  ],
  new_home: [
    "bought our first house",
    "bought our first home",
    "closed on our house",
    "moved into our new house",
    "first night in our new house",
    "officially homeowners",
  ],
  new_business: [
    "started my own business",
    "opened my own business",
    "launched my own business",
    "opened my own shop",
    "registered my LLC",
    "officially self-employed",
  ],
  loss_of_parent: [
    "my mom passed away",
    "my dad passed away",
    "my mother passed away",
    "my father passed away",
    "lost my mom",
    "lost my dad",
  ],
};

const MAX_KEYWORDS = 10; // same limit as the backend

type Props = {
  lifeEvent: string;
  keywords: string[];
  onChange: (keywords: string[]) => void;
};

export function PhraseSuggestions({ lifeEvent, keywords, onChange }: Props) {
  // Only show phrases that aren't added yet.
  const phrases = (PHRASES[lifeEvent] ?? []).filter((phrase) => !keywords.includes(phrase));
  if (phrases.length === 0) return null;

  const full = keywords.length >= MAX_KEYWORDS;

  return (
    <div className="space-y-2 rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-emerald-900">People often say</p>
        <button
          type="button"
          disabled={full}
          onClick={() => onChange([...keywords, ...phrases].slice(0, MAX_KEYWORDS))}
          className="text-xs text-emerald-700 hover:underline disabled:opacity-50"
        >
          Add all
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={full}
            onClick={() => onChange([...keywords, phrase])}
            className="flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-1 text-sm text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
          >
            <Plus className="size-3.5" />
            {phrase}
          </button>
        ))}
      </div>
      <p className="text-xs text-emerald-900/70">
        Phrases people use about their own life find real posts far better than hashtags.
      </p>
    </div>
  );
}
