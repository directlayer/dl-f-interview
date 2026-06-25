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

We have **~75 minutes** together: a hands-on build (~30 min), a detail-view
prototype (~30 min), open questions (~10 min), and your questions (~5 min).
Nothing after the build needs production code — it's about your thinking. Skim
the agenda first, then set up from [**The repo**](#the-repo) further down.

**Part 1 · Hands-on build (~30 min)**

1. **Read the codebase — out loud.** Build a mental model: what's here and how
   data flows.
2. **Quick audit & fix.** Say what you'd check and why, then fix what you find.
3. **Surface the AI match score — on every card.** Show the AI score on *all*
   result cards.

**Part 2 · Detail-view prototype (~30 min)** (no code required)

4. **Property detail view — idea → prototype.** Run a real (if compressed)
   process and land on a shareable prototype proposal you'd bring to the team.

**Wrap-up (~15 min)**

5. **Open questions (~10 min).** Tooling & design system, other property types,
   performance, production confidence, usage insight — plus a quick reflection on
   what you'd prioritise, trade off, and tackle next.
6. **Your questions (~5 min).** Your turn — ask us anything.

The rest of this section expands each step.

### Part 1 · The hands-on build (~30 min)

What we'd like you to do, hands-on:

1. **Read the codebase — out loud.** Walk us through the project: what's here,
   how data flows, how the search works, where the AI Scoring API fits. We care
   how you build a mental model.
2. **Quick audit & fix.** Tell us **what you'd check** and why, then **fix what
   you find** — how you reason about quality, correctness, performance and UX
   matters more than the count.
3. **Surface the AI match score — on every card.** Show the AI score on **all**
   result cards.

### Part 2 · Property detail view — idea → prototype (~30 min)

No production code required from here on. Prototype however you like (Figma, a
rough coded sketch, a whiteboard) or just talk us through it.

How would you build a **property detail view**? This part is about your
**process**: what's important to you, how you approach it, what you'd include and
why — ideally landing on a **prototype proposal** (in **Figma**, in **code**, or
whatever lets you think best) of the kind you'd **share with the team to gather
feedback**. Walk us through your decisions and trade-offs; treat us as that team.

A strong detail view lets a user quickly understand a property in a **clean,
legible and engaging** way — the **key facts** (enough to ask their own questions
and form assumptions) — and helps them **organise their search** so they don't
lose time. At a high level, how would you fit sections like **Documents**,
**Around** (neighbourhood), an **activity feed**, and **any AI feature** that
makes sense?

### Open questions (~10 min)

- **Tooling, design system & team workflow.** How would you set up the tools, the
  **design system and shared components** so the whole team can quickly prototype
  and co-create user flows together — and translate them smoothly into
  **consistent** production code?
- **Other property types.** We've shown **flats**, but the catalogue has offices,
  retail, parking, land… Is that a problem for your approach? How would you handle
  it?
- **Performance.** How do you keep the surface fast as it grows?
- **Production confidence & consistency.** How do you ship to production with
  consistency and no regressions?
- **Usage & insight.** How do you track usage, so we learn what works, what
  doesn't, and improve the UI from real signal?
- *(One more — your interviewer will add it live.)*

To wrap up, a quick **reflection**: what you'd prioritise or trade off, what
you'd tackle next, and what you'd do differently.

### Your questions (~5 min)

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
