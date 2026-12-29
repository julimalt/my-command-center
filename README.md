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
