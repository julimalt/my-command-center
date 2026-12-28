# My Command Center — starter

A Next.js starter for a personal + business dashboard with two separate Google Calendar connections.

## What is included

- Next.js app shell using the wine / Ferrari red / hot pink / ivory palette.
- Firebase Authentication sign-in.
- Separate OAuth connection slots for `personal` and `work` Google accounts.
- Google Calendar event listing from both connected accounts.
- Create-event API for either calendar.
- Refresh tokens encrypted with AES-256-GCM before being stored in Firestore.
- Firebase Firestore rules that deny client access to calendar connection documents.

## Important status

This is a starter foundation, not a finished production app. The calendar connection and event APIs need to be configured with your own Firebase and Google Cloud projects. The dashboard currently demonstrates calendar connections and event creation; goals, tasks, finance, projects, habits, reminders, editing/deleting events, and richer calendar views are the next development milestones.

## Requirements

- Node.js 20+
- A Firebase project
- A Google Cloud project with Google Calendar API enabled
- A Google OAuth 2.0 Web application client
- A GitHub account and Vercel account for deployment

## 1. Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## 2. Firebase setup

1. Create a project at https://console.firebase.google.com/
2. Add a Web App in Project settings.
3. Enable Authentication > Sign-in method > Google.
4. Create a Cloud Firestore database.
5. In Project settings > Service accounts, generate a private key.
6. Base64-encode the complete service-account JSON and place it in `FIREBASE_SERVICE_ACCOUNT_BASE64`.
7. Copy the Firebase Web App config values into the `NEXT_PUBLIC_FIREBASE_*` variables.
8. Publish `firestore.rules` to Firestore.

To base64-encode the service account JSON:
- macOS/Linux: `base64 -i service-account.json | tr -d '\\n'`
- PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('service-account.json'))`

Never commit the service account JSON or `.env.local`.

## 3. Google Calendar OAuth setup

1. Open https://console.cloud.google.com/
2. Create/select a Google Cloud project.
3. Enable **Google Calendar API** and **Google People API** (the latter supplies the connected account email).
4. Configure Google Auth Platform / OAuth consent screen.
5. For initial testing, add both Google account email addresses as test users if the app is in Testing mode.
6. Create an OAuth Client ID of type **Web application**.
7. Add authorized redirect URI:
   - Local: `http://localhost:3000/api/calendar/callback`
   - Production: `https://YOUR-VERCEL-DOMAIN/api/calendar/callback`
8. Put the client ID and client secret in `.env.local`.
9. Set `GOOGLE_REDIRECT_URI` to the exact redirect URI used above.

The app requests Calendar events access plus OpenID/email identity. The user authorizes the personal and work accounts separately using the two connection buttons. Use an OAuth consent screen configuration appropriate for your deployment and review Google's verification requirements before public distribution.

## 4. Generate server secrets

Generate a 32-byte encryption key and a separate random OAuth state secret. Example with Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Put the first output in `TOKEN_ENCRYPTION_KEY` and the second in `OAUTH_STATE_SECRET`.

## 5. Deploy

1. Push this project to a private GitHub repository.
2. Import the repository into Vercel.
3. Add every `.env.local` variable to Vercel Project Settings > Environment Variables.
4. Set `APP_URL` to your production URL.
5. Set `GOOGLE_REDIRECT_URI` to the production callback URL.
6. Add the production callback URL to the Google OAuth client's authorized redirect URIs.
7. Deploy.

## Security and product notes

- Calendar refresh tokens are encrypted before being saved to Firestore.
- The encryption key, Firebase Admin service account, and Google client secret must remain server-only environment variables.
- Do not add a `NEXT_PUBLIC_` prefix to secrets.
- Do not commit `.env.local`, service-account JSON, OAuth client secrets, or encryption keys.
- This starter stores one personal and one work Google account per signed-in dashboard user.
- It currently reads upcoming events and creates events. Editing/deleting events, recurrence, conflict handling, token revocation, sync jobs, audit logs, and robust error handling should be implemented and tested before relying on it for critical scheduling.
- Google OAuth scopes and app publishing/testing status should be reviewed before inviting other users.
