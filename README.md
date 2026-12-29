# Jules HQ — Mobile navigation update

Incremental update for the existing Jules HQ repository.

## Included
- Adds a direct **Idiomas** destination to the desktop navigation.
- Adds **Idiomas** immediately to the left of the central Quick Add (+) button in the mobile bottom navigation.
- Uses a seven-column responsive layout for Today, Work, Idiomas, Quick Add, Content, Personal and Finanzas.
- Keeps the existing Quick Add behavior and Firebase data model.
- Removes the duplicate lower **Add transaction** button from the Finances section; the prominent **New transaction** action remains in the finance banner.
- Uses Buenos Aires local calendar dates when filtering and ordering upcoming dashboard events, to avoid displaying events that have already passed due to UTC date shifts.

## Apply
Copy the contents of `mcc-update` over the existing repository, replacing matching files. Do not delete files that are not included in this incremental update. Commit to `main` and let Vercel deploy.

No new environment variables, Firebase collections, or permissions are required.

## Validation
ZIP integrity and TSX syntax were checked. A complete Next.js build was not run because the full repository dependencies and project manifest are not included in this incremental package.
