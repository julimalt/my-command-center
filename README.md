# My Command Center — expanded workspace

This update adds working, user-specific CRUD screens for Goals, Daily tasks, Finances (ARS and USD kept separate), Projects, Habits and Weekly review. It preserves the existing Google sign-in and separate Personal / Work Google Calendar integration.

## What's included

- Firebase Authentication sign-in.
- Separate Google Calendar OAuth connections for personal and work accounts.
- Calendar event listing and basic event creation.
- Goals with area, period, target date, progress and notes.
- Daily tasks with date, priority, category, status and completion checkbox.
- Finance transactions with income/expense, category, date and currency. ARS and USD balances are calculated separately; no exchange rate is assumed.
- Projects with area, status, priority, target date, progress and next step.
- Habits with frequency, target and category.
- Weekly reviews with wins, challenges, learning, next-week priorities and wellbeing notes.
- Per-user data stored in Firestore through authenticated server API routes.
- User data is scoped by Firebase Authentication UID. The browser cannot directly read/write Firestore; API routes verify Firebase ID tokens and use Firebase Admin.

## Important before uploading

This is a functional first version of the workspace, not a fully audited production financial or calendar system. Test it with non-critical sample data first. It does not yet include recurring tasks, habit streak calculations, CSV export, budgets, exchange-rate conversion, attachments, notifications, or calendar event editing/deletion.

## Update the existing GitHub repository

1. Download and unzip this package.
2. Open your existing GitHub repository in the browser.
3. Upload the contents of this folder into the repository root, keeping the existing folder structure (`app`, `lib`).
4. When GitHub asks whether to replace existing files, confirm replacement for the files included here. New file: `app/api/data/route.ts`.
5. Do not upload `.env.local`, Firebase service-account JSON files, OAuth secrets, or any generated credentials.
6. Commit the changes to the `main` branch. Vercel should start a new deployment automatically if GitHub integration is connected.

## Files changed / added

- `app/page.tsx`: real navigation and the six data sections.
- `app/globals.css`: responsive forms, cards, finance summaries and navigation styling.
- `app/api/data/route.ts`: authenticated GET/POST/PATCH/DELETE API for the allowed Firestore collections.
- `firestore.rules`: denies direct browser access; server routes use Firebase Admin SDK.

## Environment variables

The existing Vercel environment variables are reused. No new environment variables are required by these features. Keep all secrets server-side:

- `FIREBASE_SERVICE_ACCOUNT_BASE64`
- `GOOGLE_CLIENT_SECRET`
- `TOKEN_ENCRYPTION_KEY`
- `OAUTH_STATE_SECRET`

The Firebase web API key and web app identifiers use the existing `NEXT_PUBLIC_FIREBASE_*` variables.

## Firestore

The app stores data under:

`users/{firebaseUid}/{collection}/{documentId}`

Allowed collections: `goals`, `tasks`, `projects`, `habits`, `finances`, `weeklyReviews`.

The API only accepts these collection names, verifies the signed-in Firebase ID token on every request, and uses the verified UID to scope reads and writes. Calendar refresh tokens remain in the separate server-only `calendarConnections` collection.
