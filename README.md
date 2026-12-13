# Heilbronner Wissenskompass – KI- & Quanten-Ökosystem Heilbronn-Franken (Pilot)

One-Stop-Shop prototype: one entry point for learning, continuing-education and innovation offers in the Heilbronn-Franken region.
The pilot covers 20 providers / 50 offers from the CSV "KI-Ökosystem" (Stand 20.08.2026).

## How it works

- **Classic search:** keyword plus six filters (who, topic, prior knowledge, format, where, cost) and a Search button.
- **AI search (explicit button only):** open **Describe it to AI** next to Reset, describe your need in your own words (English or German) and press **Search with AI**.
  `POST /api/interpret` turns the text into **filters only**. With `AI_GATEWAY_API_KEY` set (or on Vercel via OIDC) it uses
  `anthropic/claude-haiku-4.5` through the Vercel AI Gateway, validated against fixed enums; without a key it falls back to a keyword parser.
  The recognised filters are shown and copied into the classic form for refinement.
- **Results come only from `src/data/catalog.ts`.** The AI never produces offers, contacts or links.
- After a search: list of offers with link, contact and open data issues, and a **View on map** toggle (Leaflet + OpenStreetMap).

## Run locally

```bash
npm install
npm run dev
```

Optional: put `OPENAI_API_KEY=...` (uses `gpt-5.4-mini`) or `AI_GATEWAY_API_KEY=...` in `.env.local` to turn on AI interpretation.

Optional: put `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=phc_...` (PostHog US Cloud project) in `.env.local` and in the hosting environment to turn on usage analytics and session recording. Without it nothing is sent. Events go through `/ingest` (rewrites in `next.config.ts`); typed text is masked and the AI search text is never sent. Visitors can opt out via the footer link.

## Upcoming events

```bash
npm run events
```

Reads each provider's events page (list: `src/data/sources.ts`) and writes `src/data/events.json`. The AI only extracts: an event is kept only if its title and date appear on the page, and its link only if it sits next to the title. Results show the next three dates once per provider, with the page and check date. Re-run it regularly (e.g. nightly).

## Sources page

The small **Quellen** button in the footer opens `/quellen`: after a password it lists every provider and offer with its tags, topics, target groups, link, the pages the scraper reads, the last check date and the number of upcoming events. It reads the same data the app and the scraper use, so it cannot drift from them.

Put `SOURCES_PASSWORD=...` in `.env.local` and in the hosting environment. Without it the page stays locked. The password is checked on the server (`/api/sources`), with 10 wrong tries per visitor per 10 minutes. It keeps this view private, not the data: offers and tags are already in the site's public JavaScript.

## Deploy to Vercel

```bash
npm i -g vercel
vercel link
vercel deploy
```

On Vercel the AI Gateway authenticates via OIDC automatically. No key is needed once AI Gateway is enabled for the team.

## Data

`src/data/catalog.ts`. Values are normalised from the CSV only; uncertain values are listed in `issues` and shown to users, never guessed.
Not yet available: dates matched to individual offers (events are per provider), gender filter beyond the "Frauen" target group, and automatic sync with provider websites.

## Angebotsfinder

Uli's Angebotsfinder is served at `/finder` (`public/finder`, route in `next.config.ts`); its data lives in Supabase (`supabase/`).
