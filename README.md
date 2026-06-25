# DirectLayer — Technical Interview

The practical challenge for the **Founding Product Engineer (frontend-dominant)**
role — a role that owns the product surface end-to-end, from product discovery
and UX through to shipping generative, AI-first interfaces. So this is **not just
a coding test**: we care as much about how you *decide what to build*, iterate,
and bring others along as we do about the code.

> *"This is our search results page, backed by Algolia. Buyers (and the brokers
> helping them) use it to find a property that fits their needs. Right now it's a
> raw list. Spend the session making it a product surface you'd be proud to ship.
> Where you take it is up to you — we care as much about how you decide what to
> build as the code itself."*

**You own the direction** — deciding *what* matters and why is part of the
exercise. Depth and judgement beat breadth.

## Agenda

We have **~75 minutes**: a hands-on build (~30 min), a detail-view prototype
(~30 min), open questions (~10 min), and your questions (~5 min). Nothing after
the build needs production code — it's about your thinking. Skim this, then set
up from [**The repo**](#the-repo) below.

### Part 1 · Hands-on build (~30 min)

1. **Read the codebase — out loud.** Walk us through what's here, how data flows,
   how search works, and where the AI Scoring API fits. We care how you build a
   mental model.
2. **Quick audit & fix.** Tell us what you'd check and why, then fix what you
   find — quality, correctness, performance, UX. How you reason matters more than
   the count.
3. **Surface the AI match score — on every card.** Show the AI score on **all**
   result cards.

### Part 2 · Detail-view prototype (~30 min)

How would you build a **property detail view**? This is about your **process**:
what matters to you, how you approach it, what you'd include and why — landing on
a **prototype proposal** (Figma, code, or whatever lets you think best) you'd
share with the team for feedback. Prototype however you like, or just talk us
through it; treat us as that team.

A strong detail view lets a user grasp a property in a **clean, legible and
engaging** way — the **key facts** to ask their own questions — and helps them
**organise their search** without losing time. How would you fit sections like
**Documents**, **Around** (neighbourhood), an **activity feed**, and **any AI
feature** that makes sense?

### Part 3 · Open questions (~10 min)

- **Tooling, design system & team workflow.** How would you set up the tools,
  design system and shared components so the whole team can prototype and
  co-create flows together — and translate them into **consistent** production
  code?
- **Other property types.** We've shown **flats**, but the catalogue has offices,
  retail, parking, land… Is that a problem for your approach?
- **Performance.** How do you keep the surface fast as it grows?
- **Production confidence & consistency.** How do you ship with consistency and
  no regressions?
- **Usage & insight.** How do you track usage, so we learn what works and improve
  the UI from real signal?
- *(One more — your interviewer will add it live.)*

To wrap up, a quick **reflection**: what you'd prioritise or trade off, tackle
next, and do differently.

### Part 4 · Your questions (~5 min)

Your turn — ask us anything about the role, the team, the product, or how we work.

## The repo

### The product

A **React + TypeScript + Vite** front-end for a real-estate sourcing flow. The
`/search` view is powered by **Algolia** (`react-instantsearch`). A lightweight
**Express** service provides **AI Scoring** of each listing against a fixed
buyer brief (score + reasoning).

**Stack:** Vite / React / TypeScript · Tailwind + a few shadcn primitives ·
Algolia hosted search · Express AI Scoring API (`server/`, frozen mock data).

### Getting started

```bash
bun install
bun run dev:all      # front-end on :8080  +  evaluation API on :3001
# or run them separately:
bun run dev          # front-end on :8080
bun run server       # evaluation API on :3001
```

> ⚠️ **Work against this exact search:**
> http://localhost:8080/search?query=paris&menu%5Bcategory%5D=flat
>
> We only have **limited mock data**: evaluations exist for the **first ~100
> results of that query**. Other searches return listings with no score.

Optional environment (`.env.local`, git-ignored):

```bash
VITE_GOOGLE_MAPS_API_KEY=your_key_here      # location field (Google Places, New)
VITE_ALGOLIA_APP_ID=your_app_id             # override the built-in search key
VITE_ALGOLIA_SEARCH_KEY=your_search_only_key
```

### AI Scoring

The buyer we're scoring for wants:

> *A ~75 m² flat, with at least 2 bedrooms, a small balcony, ideally a wooden
> floor, ideally the top floor with a lift, anywhere close to metro line 1.*

| Method & path | Description |
| --- | --- |
| `GET /api/health` | `{ ok, count }` |
| `GET /api/brief` | The buyer brief the scores are based on |
| `GET /api/evaluations/:objectID` | Evaluation for **one** listing |

```jsonc
// GET /api/evaluations/:objectID
{
  "objectID": "f60f3ff8-…",
  "score": 92,                  // 0–100 vs the brief
  "summary": "Near-perfect: 77 m², 2 bedrooms, balcony, lift, top floor, 241 m from Bastille (M1).",
  "pros":     ["77 m² matches the target", "2 bedrooms", "…"],
  "cons":     [],
  "unknowns": ["Floor material not stated"]
}
```

Each request carries a small simulated latency. Full contract:
[`server/README.md`](./server/README.md).

#### Listing shape (Algolia hit — trimmed)

```jsonc
{
  "objectID": "f60f3ff8-…",
  "surface_m2": 77,
  "bedrooms": 2,
  "rooms": 3,
  "floor": 4,
  "is_last_floor": true,
  "amenities": ["BALCONY", "CELLAR"],
  "building": { "floors": 5, "amenities": ["ELEVATOR"] },
  "_geoloc": { "lat": 48.85, "lng": 2.37 },
  "location": { "city": "Paris", "postal_code": null },
  "transaction_types": ["sale"],
  "price_cents": 89000000,
  "picture_urls": ["https://…/photo1.jpg"]
}
```

## Evaluation criteria

In no particular order:

- **Product sense & discovery** — how you decide what to build, frame the problem, and imagine the right flow and UI
- **UX sensibility & craftsmanship** — taste, polish, attention to detail
- **Frontend craft & ownership** — React/TypeScript architecture, performance, edge cases; owning a feature end-to-end (the bar is high)
- **Design system & prototyping** — reusable patterns and shared components the whole team can build and prototype on; consistency over one-off polish
- **Iteration & velocity** — bias to ship and learn; pragmatic to production (80% today beats 100% next week)
- **Collaboration & ownership** — thinking out loud, gathering and folding in feedback, driving it end-to-end
- **Communication** — explaining your reasoning and trade-offs

Note: TypeScript is encouraged but not mandatory.
