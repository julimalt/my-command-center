# JULI HQ

JULI HQ is a personal and professional workspace built with Next.js, Firebase Authentication, Firestore (through authenticated server routes), and separate Google Calendar connections for Personal and Work.

## Dashboard areas

- **Today:** priorities, open tasks, follow-ups, active projects and calendar connection status.
- **Inbox:** quick capture for tasks, ideas, reminders and meeting notes; move captured items into Tasks, Projects, Content Studio or Career.
- **Work Hub:** Work / Personal / All scope, next actions, waiting-for items, follow-up dates and workstreams.
- **Projects:** project status, priority, scope, target date, progress and next step.
- **Calendar & meetings:** connect Personal and Work Google accounts separately, refresh events and create events.
- **Content Studio & Content Calendar:** content ideas, drafts and publishing dates for Paddock Theory, Arcadia Tech and other channels. The calendar view groups the same content records by publishing month, so an idea entered in either view appears in both.
- **Salesforce Vault:** reusable solutions, Flow notes, formulas, troubleshooting, snippets and project references, with a quick search across saved notes.
- **Meeting Notes:** meeting summaries, attendees, decisions, action items and next meeting dates.
- **Follow-ups:** people, companies, pending replies, approvals and reminder dates. Due follow-ups appear on the Today dashboard.
- **Career & growth:** achievements, certifications, courses, skills to develop and feedback.
- **Goals, Tasks, Finances, Habits, Personal Life and Weekly Review.**

All app data is stored under `users/{uid}/{collection}` and accessed through authenticated Next.js API routes using Firebase Admin. Supported collections: `inbox`, `goals`, `tasks`, `projects`, `habits`, `finances`, `weeklyReviews`, `contentStudio`, `career`, `personal`, `salesforceVault`, `meetingNotes`, and `followUps`.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill the existing Firebase Admin, Google OAuth, encryption and Firebase client variables. Never commit `.env.local` or service-account credentials.
3. In Firebase Authentication, enable Google sign-in.
4. Create Firestore in the region you selected for the project.
5. Deploy `firestore.rules`. Browser-side Firestore access is denied intentionally; authenticated server routes use Firebase Admin.
6. Run `npm run dev` locally or deploy the `main` branch through Vercel.

## Existing calendar setup

The existing routes under `app/api/calendar/` and helper files under `lib/` support separate Personal and Work Google Calendar connections. Keep their environment variables and OAuth redirect configuration unchanged when deploying this dashboard update.

## Added in this update

- Global search across loaded workspace records.
- Archive / restore for records in collection-based sections; archived records remain in Firestore.
- Downloadable JSON backup of the records currently loaded in the app, plus CSV export from the current section. Refresh first to include the latest server data.
- The app icon and in-app mark now use the selected orbit symbol without a J monogram.

## Important notes

- Finance entries in ARS and USD are calculated separately. No currency conversion or bank connection is performed.
- `Expected income` and `Upcoming payment` are recorded separately from received income and expenses; they are not included in the balance calculation.
- This update has not been validated by a complete production build. Run `npm install` and `npm run build` before relying on the deployment. Check Vercel's build log after redeploying.

## App identity

The app is branded **JULI HQ** with the exact astral compass logo supplied by the user: a burgundy circular seal, radial marks and three ivory stars. The header, Next.js app icon and installable PWA icons use this artwork. The browser may need a fresh deployment and a reinstall/add-to-home-screen action before the new icon and app name appear.


## Official JULI HQ logo
The app header, Next.js app icon, and installable PWA icons use the exact astral compass artwork supplied by the user. Assets: `public/juli-hq-logo.png`, `public/icon-192.png`, `public/icon-512.png`, and `app/icon.png`.

## Mobile layout

The interface includes responsive layouts for phone and tablet widths, horizontally scrollable navigation, touch-sized controls, safe-area spacing, and form text sizing to avoid automatic zoom on iOS. Validate on the actual target phone after deployment; browser/device rendering can vary.


## Build fix included in this package

`app/manifest.ts` declares PWA icon purposes as separate valid values (`any` and `maskable`). Do not combine them into the string `"any maskable"`; that value fails Next.js TypeScript validation.


## Centralized dashboard redesign

- Main navigation is simplified to Today, Work, Content, Personal, and Finances.
- Work contains shortcuts to projects, tasks, calendars, meeting notes, Salesforce Vault, follow-ups, and career growth.
- Content Studio and Content Calendar use the same Firestore collection so records are not duplicated.
- Personal groups books, movies and series, wishlist, travel, board games, goals, habits, and weekly review.
- Today includes Quick Capture, daily priorities, calendar preview, follow-ups, and content/project highlights.
- Desktop uses a burgundy editorial sidebar and hero banner; mobile uses a compact header and fixed bottom navigation.
- Existing Firebase authentication, Firestore API routes, and separate Google Calendar connections are preserved.

The dashboard is responsive by CSS design, but this package still needs a full `npm run build` and real-device testing after installation.
