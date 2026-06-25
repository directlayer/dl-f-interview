# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/) and the
project adheres to [Semantic Versioning](https://semver.org/).

## [0.5.0] - 2026-06-25

### Changed
- Require Algolia credentials via environment variables (`VITE_ALGOLIA_APP_ID`,
  `VITE_ALGOLIA_SEARCH_KEY`); removed the hardcoded search-only fallback in
  `SearchPage.tsx`. The app now fails fast if they are unset.

### Security
- Removed the search-only Algolia keys from the committed source and from
  `.env.example`. The previously committed keys must be rotated in Algolia.

## [0.4.1] - 2026-06-25

### Changed
- Improved README agenda legibility: each session part is now described once,
  under parallel Part 1–4 headers (removed the duplicate outline).

## [0.4.0] - 2026-06-25

### Added
- Express AI Scoring API (`server/`): `GET /api/health`, `GET /api/brief`, and
  `GET /api/evaluations/:objectID`, with frozen mock evaluations and simulated
  per-request latency.
- Vite dev-server proxy from `/api` to the scoring service, plus `server` and
  `dev:all` scripts.
- `.env.example` template for the Algolia and Google Places keys.

### Changed
- Restructured the interview README to lead with the session agenda
  (~75 min: build, detail-view prototype, open questions, candidate questions),
  followed by the repo and AI Scoring details.

## [0.3.0] - 2026-06-25

### Added
- Property search view backed by Algolia (`react-instantsearch`).
- Faceted filters for category, transaction type, surface, and budget.
- Location search via Google Places with OpenStreetMap area boundaries.
