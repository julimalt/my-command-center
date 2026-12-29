# Jules HQ — Editorial Update (No Storage)

Actualización incremental para el proyecto existente Jules HQ (Next.js + Firebase). Esta versión conserva el dashboard, Work, Content Studio, Personal, Finances, Google Calendar, Salesforce Vault, Meeting Notes, Follow-ups, búsqueda, exportaciones CSV y backup JSON manual.

## Decisión de infraestructura

Esta versión NO incluye Firebase Storage ni carga de adjuntos. No requiere habilitar Storage, configurar buckets ni agregar variables de entorno nuevas.

## Backup disponible

Se conserva la exportación manual JSON desde el botón Backup/Export JSON de Jules HQ y la exportación CSV por sección. Descargá periódicamente el JSON y guardalo en un lugar seguro.

El backup automático en la nube queda fuera de esta versión: para hacerlo de forma real y segura hace falta elegir un destino independiente y configurar su acceso. No se simula un backup automático dentro de la misma base de datos.

## Aplicar

Copiá el contenido de `mcc-update` al repositorio existente, respetando las rutas y reemplazando los archivos coincidentes. No borres `lib/`, las rutas existentes de Google Calendar ni las variables de entorno actuales. No reemplaces archivos de configuración que no estén incluidos en este paquete.

## Validación

Revisar el build completo con `npm run build` en el repositorio completo y luego probar autenticación, calendario, operaciones de datos y exportaciones.


## Interaction and calendar refinements

- Item creation/edit forms and Quick Add open as centered modal dialogs instead of expanding inline.
- Calendar events are clickable and open a detail modal with date, time, source calendar, and a Google Calendar link when available.
- Removed Habits from the Personal dashboard navigation and weekly summary display; existing stored habit data is left untouched.
- Refreshed Content Studio and section banners with a warmer, more visual editorial treatment.
- No Firebase Storage, attachments, or new environment variables are introduced.


## Finance, personal library and learning updates

- Removed number/current installment inputs and installment labels from finance entries.
- Debt is included as a negative liability in the income-minus-expenses balance calculation.
- Added liability/debt categories (credit card debt, personal loan, bank loan, taxes and other debt).
- Combined Movies and Series into one Personal library category while retaining compatibility with existing saved records.
- Added a Language Learning space with level, goals, weekly practice, resources and notes.
- Career & Growth remains in Work as a professional development tracker for skills, courses, certifications, feedback and career goals.

## Social platform connections

Content Studio currently stores planned content and platform metadata. Direct publishing/analytics integrations are not enabled by this update. Instagram publishing requires eligible professional accounts and Meta app permissions; TikTok publishing requires TikTok developer app approval and Content Posting API access. Connections should be implemented with OAuth and server-side token storage, starting with account linking and then adding supported publishing/analytics features.


## Build syntax correction
- Closed the calendar event-creation modal backdrop wrapper in `app/page.tsx`. This fixes the JSX structure around the event form and event-detail modal.


## Language Learning and banner refinement

- Removed Weekly Review from the Personal dashboard.
- Reordered the six Personal modules so Languages is the final card, producing a 3-by-2 desktop grid.
- Added a Language Learning Lab with cross-language starting resources for lessons, pronunciation, native audio and vocabulary (Duolingo, YouGlish, Forvo and Anki).
- Expanded each language record with study material, pronunciation practice, vocabulary, resources and a weekly plan.
- Refined Work, Personal and Content Studio banners with consistent spacing, typography, contrast and responsive behavior.
- The external learning resources open their own websites; the app stores the learner's notes and plans and does not claim to generate audio or lessons automatically.


## Books reading tracker

- Books now has a dedicated reading shelf with All, Currently reading, Want to read and Finished filters.
- Added book metadata fields: ISBN, publisher, publication year, language, author, genre, rating, cover URL, page count and dates.
- Added current-page progress and progress bars, total reading time, page totals and session counts.
- Added an in-app reading timer with Start reading / Stop & save, plus manual session logging. Sessions update the existing Personal book record in Firestore through the existing data API.
- Existing Books records remain in the same `personal` collection. No Firebase Storage, new collection, external account or environment variable is required.
- The timer records elapsed minutes when stopped; page progress is confirmed at save time. Cover lookup remains available through the existing media search flow.


## Banner and Language Learning navigation fix

- Personal now opens Languages as a dedicated section from the bottom-right tile of the 3×2 Personal grid; it no longer treats `languages` as a Personal list filter.
- Added a dedicated LanguageList view for saved language plans, showing level, goal, status, next milestone, weekly practice, study material, pronunciation, vocabulary, resources and weekly plan.
- Added a clear return-to-Personal action and an Add a language action in the Language Learning banner.
- Reworked the Work, Personal, Content Studio and Language Learning banners with explicit grid layouts, sizing, spacing, overflow handling and mobile breakpoints to prevent overlapping/offset content.
- No new collections, Firebase Storage, or environment variables. Language plans continue to use the existing `languages` collection.


## Debt schedules and total calculation

- Debt entries now have debt-only fields for payment amount per period and number of payments.
- Monthly, quarterly or yearly frequency can be selected using the existing Frequency field.
- The form previews the calculated total (payment amount × number of payments) before saving.
- For a new debt, the calculated total is stored as the original amount and starting remaining balance; paid amount starts at zero.
- Register Payment continues to record each actual payment as an Expense and atomically reduces the debt's remaining balance in the existing Firestore transaction.
- Debt cards show original total, remaining balance, paid amount, payment frequency, number of payments and payment amount.
- Existing one-off debts remain supported by using their amount and a single payment.


## Today — next-seven-days attention panel
- Added a compact actionable panel to Today that brings together open tasks, follow-ups, upcoming payments and planned content due within the next seven days.
- Items are sorted by date, visually distinguish overdue items, and open the relevant section when selected.
- The panel only uses existing Firestore-backed records already loaded by the app; no new collections, permissions, API routes, integrations or environment variables are introduced.

## UX refinement — modal-first creation, Personal drill-down and banners
- Creation and editing forms use the shared fixed modal overlay; calendar event creation uses the same modal card treatment.
- Personal category cards now open a focused category view with a clear Back to Personal action. The category view hides the dashboard cards so the selected section is the focus.
- The create action inside a Personal category preselects that category in the form.
- Work, Personal, Content Studio and Language Learning banners have a final visual reset with explicit warm color gradients, spacing, stacking and mobile layouts to prevent overlapping content.
- No new Firebase collections, permissions, or environment variables are introduced.
