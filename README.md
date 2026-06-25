# DirectLayer AI Agent — v0.3 MVP vision prototype

Demo-only Vite + React + TypeScript front-end for an AI real-estate sourcing flow
(French copy, no backend). The `/search` results are served from a hosted Algolia
index; location lookup uses Google Places and OpenStreetMap / Nominatim.

## Getting started

```bash
bun install
bun run dev      # Vite dev server on :8080
```

## Environment

The `/search` location field uses the Google **Places API (New)**. Provide a key
in `.env.local` (git-ignored via the `*.local` rule):

```bash
VITE_GOOGLE_MAPS_API_KEY=your_key_here
```

Enable **Places API (New)** on the key in Google Cloud. Area boundary polygons on
`/search` are fetched from OpenStreetMap / Nominatim and need no key.

The Algolia search index is reached with a built-in search-only (public) key. To
point at your own index, override the defaults:

```bash
VITE_ALGOLIA_APP_ID=your_app_id
VITE_ALGOLIA_SEARCH_KEY=your_search_only_key
```
