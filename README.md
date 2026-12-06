# Amanet Listen

A social listening tool that helps a team find people talking publicly about life events
(a new baby, a new home, starting a business, losing a parent) and start a genuine
conversation with them.

A staff member enters keywords or hashtags. The tool searches public posts through
official APIs, checks whether each post is really about the author's own life event,
and drafts a thoughtful reply. **A person reviews every message. Nothing is sent
automatically: the tool has no ability to post or message anyone.**

> Status: work in progress (take-home task, December 2026).

## How it works

1. **Search**: keywords and hashtags, run on Bluesky and X through their official APIs.
2. **Filter**: cheap rules in code remove obvious noise (link shorteners, ads, old posts).
3. **Check**: an AI model classifies each remaining post (own life event? someone else's?
   ad? sensitive? possible minor or person in distress?).
4. **Draft**: for posts that pass, a second AI model drafts a reply based on what the
   person actually wrote.
5. **Review**: the reviewer edits, regenerates, skips, or approves and copies the reply,
   then posts it themselves. Every approval is recorded.

## Stack

| Part | Technology | Hosting |
|---|---|---|
| Frontend | Next.js, TypeScript, Tailwind, shadcn/ui | Vercel |
| Backend | FastAPI (Python), SQLAlchemy, Alembic | Railway |
| Database | PostgreSQL | Railway |
| AI | OpenAI | - |
| Sources | Bluesky API, X API v2 | - |

See [`docs/decisions.md`](docs/decisions.md) for why each choice was made.

## Repository structure

```
frontend/   Next.js app
backend/    FastAPI app
docs/       research, decisions and notes on AI usage
```

## Running locally

_Coming soon._

## Documentation

- [`docs/research.md`](docs/research.md): what real posts on Bluesky and X look like, found by hand before writing code
- [`docs/decisions.md`](docs/decisions.md): key decisions and the reasons behind them
- [`docs/ai-usage.md`](docs/ai-usage.md): where AI helped and where it got things wrong