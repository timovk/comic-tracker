# Longbox

A reading log for the Marvel Comics app. Stamp issues as you read them, see your progress per series, earn trophies, and pick up on any device where you left off.

An unofficial personal project, not affiliated with Marvel or WEBTOON.

## What it does

- **Index**: every series in your catalog, with search and filters by character, event, decade and reading status.
- **Series pages**: a cover wall where one tap stamps an issue read with today's date. "Mark read up to…" and "Mark all" fill in runs you've already read, with undo.
- **Shelf**: the runs you're in the middle of, each with its next issue ready to stamp, plus a long box of spines showing how far along each run is.
- **Trophies**: 24 trophies for milestones, finished runs, characters, eras, reading habits, and a few secret ones.
- **Stats**: totals, streaks, a reading calendar, and breakdowns by decade and character.
- **Sync** across devices through your own free Supabase project, with offline support and a downloadable backup.

Bulk marks ("mark all", "mark up to") record issues as read without a date, so filling in your history counts towards totals and completion but not towards streaks or daily trophies.

## Guides

- **[Adding comics](ADDING-COMICS.md)**: how to add a series to the catalog from the GitHub website.
- **[Setup](SETUP.md)**: publishing the site, turning on sync, installing on your phone.

## How it's built

| Part | Where |
|---|---|
| Catalog files, one per series | [`catalog/series/`](catalog/series) |
| Catalog checker and builder | [`scripts/build-catalog.ts`](scripts/build-catalog.ts), [`src/catalog/parse.ts`](src/catalog/parse.ts) |
| Progress store and sync merge rule | [`src/state/`](src/state) |
| Trophies and stats | [`src/achievements/`](src/achievements) |
| Database schema | [`supabase/schema.sql`](supabase/schema.sql) |
| Pages and styles | [`src/pages/`](src/pages), [`src/styles.css`](src/styles.css) |
| Approved design mock | [`design/`](design) |

React, TypeScript and Vite, deployed to GitHub Pages by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every push checks the catalog, type-checks and runs the tests; pushes to `main` also deploy.
