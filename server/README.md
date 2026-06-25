# AI Scoring

A lightweight Express service that returns an **AI score** for a property
against a fixed buyer brief. The evaluations are pre-computed for the first 100
results of `query=paris&menu[category]=flat` and frozen in
[`data/evaluations.json`](./data/evaluations.json) (keyed by Algolia `objectID`).

## The buyer brief

> A ~75 m² flat, with at least 2 bedrooms, a small balcony, ideally a wooden
> floor, ideally the top floor with a lift, anywhere close to metro line 1.

## Running it

```bash
bun run server     # API on http://localhost:3001
bun run dev        # frontend on http://localhost:8080 (proxies /api → :3001)
# or both at once:
bun run dev:all
```

The Vite dev server proxies `/api/*` to this service, so from the app you can
call `/api/...` directly (same origin).

## Endpoints

| Method & path | Description |
| --- | --- |
| `GET /api/health` | `{ ok, count }` |
| `GET /api/brief` | The buyer brief the scores are based on |
| `GET /api/evaluations/:objectID` | Evaluation for **one** property |

### `GET /api/evaluations/:objectID`

```jsonc
{
  "objectID": "f60f3ff8-15c1-44e8-9e44-36857962cb68",
  "score": 92,                       // 0–100 vs the brief
  "summary": "Near-perfect: 77 m², 2 bedrooms, balcony, lift, top floor and 241 m from Bastille on line 1.",
  "pros":     ["77 m² matches the target", "2 bedrooms", "Balcony and lift both confirmed", "..."],
  "cons":     [],
  "unknowns": ["Floor material not stated (possibly parquet)"]
}
```

Returns `404` if the `objectID` has no evaluation. Each request carries a small
simulated latency (~250–600 ms).

## Your task

The search view already gets a list of properties from Algolia, each with an
`objectID`. We want to surface the evaluation **score** (and detail) on each
result card.

This API only resolves **one `objectID` per request**, so rendering a page of
results means many sequential round-trips — slow, given the per-request latency.

**Expose a batch endpoint** that accepts several `objectID`s in a single request
and returns their evaluations together, then wire the search results to use it so
scores load efficiently for the whole page. How you shape the request/response,
handle missing IDs, and manage loading/error states is up to you.
