"use client";

import { ArrowUpRight } from "lucide-react";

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
  const phrases = (PHRASES[lifeEvent] ?? []).filter(
    (phrase) => !keywords.includes(phrase),
  );
  if (phrases.length === 0) return null;

  const full = keywords.length >= MAX_KEYWORDS;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-subtle">Try a phrase</span>
      {phrases.map((phrase) => (
        <button
          key={phrase}
          type="button"
          disabled={full}
          onClick={() => onChange([...keywords, phrase])}
          className="flex items-center gap-1.5 rounded-lg bg-tint/5 px-2.5 py-1 text-sm text-body hover:bg-tint/10 hover:text-strong disabled:opacity-40"
        >
          {phrase}
          <ArrowUpRight className="size-3.5 text-subtle" />
        </button>
      ))}
      <button
        type="button"
        disabled={full}
        onClick={() =>
          onChange([...keywords, ...phrases].slice(0, MAX_KEYWORDS))
        }
        className="px-1 text-sm text-soft hover:text-strong disabled:opacity-40"
      >
        Add all
      </button>
    </div>
  );
}
