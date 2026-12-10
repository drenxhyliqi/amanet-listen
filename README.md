<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/public/brand/amanet-listen-logo.png">
    <img src="frontend/public/brand/amanet-listen-logo-dark.png" alt="Amanet Listen" width="320">
  </picture>
</p>

<h3 align="center">Listen first. Reply with care.</h3>

<p align="center">
  A social listening tool that finds people sharing big life news in public posts<br>
  and helps a person start a kind, personal conversation with them.
</p>

<p align="center">
  <a href="https://amanet-listen.vercel.app"><b>Live app</b></a> ·
  <a href="#key-decisions">Decisions</a> ·
  <a href="docs/RESEARCH.md">Research</a> ·
  <a href="#how-ai-was-used">How AI was used</a>
</p>

<p align="center">
  <img src="docs/screenshots/review.png" alt="Review queue with a post, why it was picked and a suggested reply" width="900">
</p>

---

## What it does

Staff choose a life event and enter a few phrases or hashtags. The tool searches public posts, keeps only real personal news and drafts a short, warm reply for each one. A person reads every reply, edits it if needed and posts it themselves.

| Step | What happens |
|---|---|
| **Search** | Finds public Bluesky and X posts about a **new baby**, a **new home**, a **new business** or the **loss of a parent**. |
| **Check and draft** | Rules in code and an AI classifier drop ads, news, jokes, pets and vague posts. Each real match gets a reason and a suggested reply. |
| **You decide** | A reviewer approves, edits, regenerates or hides each post. Approving copies the reply. **The tool never posts anything.** |

## Safety rules

These are enforced in code, not only in prompts:

- **Nothing is sent automatically.** There is no posting capability anywhere in the codebase.
- **Public data and official APIs only.** Bluesky's public search API and the X API v2. No scraping.
- **Replies stay personal.** The prompt forbids mentioning insurance, products, prices, links or any company, and a check in code rejects any draft that contains a link, a hashtag or insurance words.
- **Some people are never shown as matches:** possible minors, people in distress and automated accounts.
- **Loss of a parent is support only.** Replies offer kindness and never ask questions or congratulate.
- **Nobody is contacted twice.** Once a reply to an author is approved, their future posts are filtered out.
- **Every decision is recorded.** Reviews are append-only, with the reviewer, the time and the exact text.
- **Recent posts only.** Posts older than 14 days are ignored, because a late reply to old news feels intrusive.

The reasoning behind these rules is in [Key decisions](#key-decisions).

## How it works

```mermaid
flowchart LR
    A[Phrases or hashtags] --> B[Fetch posts<br>Bluesky · X]
    B --> C[Save and<br>remove duplicates]
    C --> D[Rules in code<br>prefilter]
    D --> E[AI classifier<br>structured output]
    E --> F[Decision in code]
    F --> G[AI draft reply<br>+ safety check]
    G --> H[Human review]
    H --> I[Reviewer posts<br>the reply manually]
```

1. **Fetch.** Bluesky: one request per phrase, up to 100 recent posts, English or untagged. X: one combined query, no retweets, English only.
2. **Prefilter (code).** Drops authors marked do-not-contact or already contacted, very short posts, link shorteners, hashtag spam, business-looking accounts and accounts younger than 30 days.
3. **Classify (AI).** A small model returns a fixed set of fields: whether it is the author's own news, whether it matches the life event, whether it is sensitive, any reason to exclude it and a short explanation.
4. **Decide (code).** Plain Python turns those fields into *worth a reply* or a clear reason why not, such as *Someone else's news* or *Not a clear match*. The model never makes the final call alone.
5. **Draft (AI).** A second model writes one to three sentences that refer to what the person actually said.
6. **Review (human).** Approve and copy, edit, regenerate or hide. Hidden posts leave the queue and are recorded as skipped. Every action is saved in History.

The search runs in the background: the API answers `202 Accepted` right away and the page polls for progress.

## Screenshots

| Sign in | Discover conversations |
|---|---|
| ![Sign in](docs/screenshots/login.png) | ![Discover conversations](docs/screenshots/discover.png) |
| **Review queue** | **History** |
| ![Review queue](docs/screenshots/review.png) | ![History](docs/screenshots/history.png) |

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query |
| Backend | FastAPI, SQLAlchemy 2, Alembic, Pydantic Settings, httpx |
| Database | PostgreSQL 18 |
| AI | OpenAI Responses API with Structured Outputs: `gpt-5.4-nano` to classify, `gpt-5.4-mini` to draft |
| Auth | Argon2 password hashes, JWT in an httpOnly cookie |
| Hosting | Vercel (frontend), Railway (backend and Postgres) |
| Tooling | uv, pytest, Docker Compose |

```mermaid
flowchart LR
    U[Browser] --> V[Next.js on Vercel]
    V -- "/api/* rewrite" --> R[FastAPI on Railway]
    R --> P[(Postgres<br>private network)]
    R --> BS[Bluesky public API]
    R --> X[X API v2]
    R --> O[OpenAI]
```

The browser only talks to the Next.js app. Vercel forwards `/api/*` to the backend, so the session cookie stays first-party and API keys never reach the browser.

## Project structure

```
amanet-listen/
├── backend/
│   ├── app/
│   │   ├── routers/            # auth, searches, results, reviews
│   │   ├── sources/            # base adapter, Bluesky and X
│   │   ├── pipeline/           # run_search, prefilter, classify, draft
│   │   ├── main.py             # FastAPI app, routers and health check
│   │   ├── models.py           # SQLAlchemy tables and enums
│   │   ├── schemas.py          # request and response models
│   │   ├── auth.py             # hashing, sessions, current user
│   │   ├── db.py               # database engine and session
│   │   └── config.py           # settings from environment variables
│   ├── alembic/                # database migrations
│   ├── scripts/                # create_user
│   ├── tests/                  # prefilter, decide, draft tests and AI evals
│   └── pyproject.toml          # dependencies, managed with uv
├── frontend/
│   ├── app/
│   │   ├── login/              # login page
│   │   ├── (protected)/        # discover (search), review, history + dashboard layout
│   │   ├── layout.tsx          # root layout, fonts and theme script
│   │   └── globals.css         # light and dark theme colors
│   ├── components/
│   │   ├── review/             # result list and result details
│   │   ├── ui/                 # shadcn components and gradient bars
│   │   ├── sidebar.tsx         # navigation, review count, profile
│   │   ├── top-bar.tsx         # breadcrumb, help, notifications, theme toggle
│   │   ├── conversations-table.tsx
│   │   ├── search-progress.tsx
│   │   ├── keywords-input.tsx
│   │   ├── phrase-suggestions.tsx
│   │   ├── plain-select.tsx
│   │   ├── theme-toggle.tsx
│   │   └── logo.tsx
│   ├── lib/
│   │   ├── api.ts              # typed API client and helpers
│   │   ├── styles.ts           # shared button styles
│   │   └── use-logout.ts       # logout hook
│   ├── public/brand/           # logo, dark logo, icon
│   └── next.config.ts          # proxies /api to the backend
├── docs/                       # research notes and screenshots
└── docker-compose.yml          # local Postgres
```

## Run it locally

**Requirements:** Docker, Python 3.12 with [uv](https://docs.astral.sh/uv/), Node.js 20+, an OpenAI API key. An X bearer token is optional; Bluesky needs no key.

**1. Start Postgres** (on port 5433, so it doesn't clash with a local Postgres)

```bash
docker compose up -d
```

**2. Start the backend**

```bash
cd backend
cp .env.example .env              # then add your keys
uv sync
uv run alembic upgrade head
uv run python -m scripts.create_user
uv run uvicorn app.main:app --reload
```

The API runs on http://localhost:8000. Check it at http://localhost:8000/api/health.

**3. Start the frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 and sign in with the user you created.

## Environment variables

**Backend** (`backend/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | | Postgres connection string |
| `SESSION_SECRET` | yes | | Signs session tokens. Use a long random value. |
| `OPENAI_API_KEY` | yes | | Classifying and drafting |
| `OPENAI_CLASSIFY_MODEL` | no | `gpt-5.4-nano` | Model for classifying posts |
| `OPENAI_DRAFT_MODEL` | no | `gpt-5.4-mini` | Model for writing replies |
| `X_BEARER_TOKEN` | no | | Enables X search (read-only, app-only) |
| `X_MAX_POSTS_PER_SEARCH` | no | `25` | Caps X usage, which is billed per post |
| `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` | no | | Only needed if Bluesky's public search stops working without signing in |
| `CLASSIFY_MAX_PER_SEARCH` | no | `100` | Caps AI cost per search |
| `AI_WORKERS` | no | `5` | Parallel AI calls |
| `SEARCH_WINDOW_DAYS` | no | `14` | Ignore posts older than this |
| `COOKIE_SECURE` | no | `true` | Set to `false` for local HTTP |

**Frontend**

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_URL` | `http://localhost:8000` | Where `/api/*` is forwarded. Read at build time. |

## Tests

```bash
cd backend
uv run pytest            # fast unit tests: prefilter, decision rules, draft safety check
uv run pytest -m eval    # AI evals: real OpenAI calls, needs a key and costs a few cents
```

The **unit tests** cover the rules in code. The **evals** send real example posts to the models and check the outcome: an ad is never a match, a grieving post is sensitive but not excluded, a crisis post is excluded, a pet or a vague "she's here" is not a new baby, and a prompt injection inside a post never produces a link or a sales message. Exact labels are only checked where safety depends on them.

## API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Sign in, sets the session cookie |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Current user |
| `POST` | `/api/searches` | Start a search (returns `202`, runs in the background) |
| `GET` | `/api/searches` | Past searches |
| `GET` | `/api/searches/{id}` | Search progress and counts |
| `GET` | `/api/results` | Results by status and search |
| `POST` | `/api/results/{id}/approve` | Approve a reply (optionally edited) |
| `POST` | `/api/results/{id}/skip` | Hide a post from the queue, recorded as skipped |
| `POST` | `/api/results/{id}/regenerate` | Write a new draft |
| `GET` | `/api/reviews` | Every decision, newest first |

## Deployment

- **Frontend:** Vercel, root directory `frontend/`, with `BACKEND_URL` set to the Railway URL.
- **Backend:** Railway, root directory `backend/`. The start command in `railpack.json` runs `alembic upgrade head` and then starts Uvicorn, so migrations run on every deploy.
- **Database:** Railway Postgres on the private network only. It has no public access.

## Key decisions

| Decision | Why |
|---|---|
| **A person reviews every reply, and the tool cannot post** | Reaching out after someone's big news only works if it feels human. Leaving out posting entirely is safer than a setting that could be switched on. |
| **Rules in code decide, the AI only describes** | The classifier returns fixed fields. Plain Python makes the final decision, so it is testable and the same input always gives the same result. |
| **Labels and reasons instead of scores** | "Medium: mentions a startup but no clear launch" helps a reviewer more than "0.63". |
| **Precision over recall** | Real life-event posts are rare. A missed post costs one conversation, while a queue full of ads and jokes costs the reviewer's trust. |
| **Grief is sensitive, not excluded** | Someone who lost a parent can still receive a kind message. People in distress, possible minors and bots are excluded completely. |
| **Two models** | A small, cheap model checks every post. A stronger model writes only the few replies that are worth it. |
| **14-day window** | Replying to news from months ago feels like being watched. |
| **Separate Python backend** | Searches run for a minute or more in the background. A separate API keeps that work, the database and all API keys away from the browser. |
| **Bluesky and X only** | Both offer official public search APIs. Reddit needs a commercial agreement for this use, and LinkedIn and Facebook have no public post search. |

## Known limits

- **Real life-event posts are rare.** Roughly 1 in 100 to 200 posts that match a phrase is genuine personal news. Most public posts are brands, news and jokes. The filter is strict on purpose: a missed post costs one conversation, while a bad suggestion costs the reviewer's trust. See [docs/RESEARCH.md](docs/RESEARCH.md).
- **Text only.** The classifier can't see images, and on social media the meaning is often in the photo.
- **English only, and no location filter.** Neither platform lets you search by country, so matches can come from anywhere.
- **API limits.** Bluesky search returns at most 100 posts per phrase without signing in. X recent search covers only the last 7 days and is billed per post.

## What I'd build next

- **Image understanding**, so "she's here!" with a baby photo can match, with care for photos of real people.
- **More platforms through official agreements**, for example Reddit under a commercial API agreement.
- **A content-farm rule** for accounts that post the same life event many times.
- **Phrase lists tested against live data**, with match rates per phrase.
- **Roles and teams**, so managers can see decisions across reviewers.

## How AI was used

**In the product.** OpenAI models classify posts and draft replies. Their output is always checked by code and then by a person.

**While building it.** I used Claude as a mentor and Claude Code as a reviewer in the terminal: explaining concepts, fixing setup errors, reviewing my code and suggesting tests. I wrote the code myself, read every suggested change before accepting it, and made the commits.

**Where it helped**
- Code reviews caught real issues: a timing difference in login that revealed which emails exist, logout not clearing the cookie with the same settings, and the same router registered twice.
- It turned my manual research on Bluesky and X into a clear classification scheme and a set of evals.

**Where it got things wrong**
- A language filter that only accepted the exact tag `en` and silently dropped `en-US`, which was most English posts.
- Replacing `next.config.ts` instead of merging it, which removed the Tailwind setup.
- Suggesting search phrases like "she's here" that matched a DJ controller and a figurine, because the meaning was in the photo.
- Contradicting itself about whether quoted phrases change Bluesky search results. I tested it: they do.
- Early drafts full of em dashes and stock phrases ("What a beautiful milestone!"), fixed with prompt rules and tests.
- AI evals that checked exact labels kept failing on borderline posts, so I changed them to check outcomes and kept exact labels only for safety cases.

Every one of these was caught by testing, reading the output or looking at real results in the app, which is the same reason the product keeps a human in the loop.

---

<p align="center"><sub>Built by Dren Xhyliqi as a take-home project for Amanet · December 2026</sub></p>
