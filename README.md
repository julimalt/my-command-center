# Jules HQ — UX & Visual Refresh

Consolidated incremental update for the existing Jules HQ repository.

## Included

### Functional fixes
- Adds `languages` to the server-side allowlist for the authenticated data API. This fixes the `Invalid data section.` error that prevented language records from loading or saving.
- Renders the Personal create/edit form as a modal. Previously the Personal section opened the form state but did not render the form, so its Create action appeared not to work.
- Keeps the shared modal-first ItemForm for content, finance, tasks, language goals and other configured sections.
- Expands Quick Capture with meeting notes, language goals and quick notes in addition to tasks, content, personal items, finance entries and events.
- Keeps event date matching aligned to the Buenos Aires local calendar day.

### Visual refresh
- Reworks the mobile header/search layout into normal document flow to prevent the title and search bar from overlapping.
- Applies a consistent Soft Academia visual system with burgundy, dusty rose, sage and champagne accents.
- Refreshes module cards, Today cards, section banners, forms and mobile navigation spacing.
- Preserves the seven-item mobile navigation with Idiomas immediately beside the central plus button.

### Language Lab
- Adds a learning progress field to language goals.
- Adds an in-app vocabulary practice area with interactive flashcards based on the user's saved vocabulary.
- Vocabulary format: one entry per line, e.g. `word - meaning or example`.
- Adds direct access to edit lessons and vocabulary from each language card.

### Existing behavior preserved
- Existing Firebase collections and authenticated API model; no new collection or environment variable required.
- Existing Google Calendar connection routes and OAuth behavior.
- Existing Finance and debt-payment logic.
- Existing book tracker, content planner and backup/export behavior.

## Apply
Copy the contents of `mcc-update` over the existing repository, replacing matching files. Do not delete files that are not included in this incremental update. Commit to `main` and let Vercel deploy.

## Validation
- ZIP integrity checked.
- TypeScript/TSX syntax transpilation checked with zero syntax diagnostics for `app/page.tsx` and `app/api/data/route.ts`.
- A complete Next.js production build was not run because the incremental package does not contain the full repository, package manifest, or installed dependencies.
