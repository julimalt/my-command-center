# JULI HQ — UX refinement update

Esta actualización mejora la experiencia de uso sin cambiar el esquema de datos de Firestore ni las conexiones existentes.

## Archivos incluidos

- `app/page.tsx`: calendario día/semana/mes, formulario visual para eventos, navegación de regreso, mejoras de Personal, Content Studio y Content Calendar, búsquedas por sección y Quick Capture corregido.
- `app/globals.css`: ajustes de interfaz, formularios, calendario, mobile y banner.
- `app/api/calendar/events/route.ts`: permite consultar eventos por rango de fechas para que las vistas semanal y mensual muestren el período elegido.
- `public/juli-hero.jpg`: banner limpio sin texto incrustado, recorte ni avatar superpuesto.
- Logo e íconos existentes de JULI HQ.

## Cómo aplicar

1. Descomprimir el ZIP.
2. Copiar el contenido de `mcc-update` al repositorio, respetando las rutas.
3. Reemplazar los archivos existentes que tengan la misma ruta.
4. No borrar ni reemplazar `lib/`, las demás rutas de `app/api/calendar/`, `app/api/data/`, `package.json`, `tsconfig.json` ni las variables de entorno de Vercel.
5. Hacer commit en `main` y revisar el build en Vercel.

## Comportamiento

- El calendario abre en vista semanal; también permite día y mes.
- Se pueden navegar períodos anteriores y siguientes. Al cambiar de período, la app solicita ese rango a Google Calendar.
- Crear un evento usa campos visuales de título, calendario, fecha, hora de inicio y fin; ya no pide ingresar fechas ISO manualmente.
- Content Calendar comparte la colección `contentStudio` existente; no duplica registros.
- Personal conserva la colección `personal` y agrega filtros por tipo. Los registros existentes no se migran ni se eliminan.

## Validación

Se verificó la transpilación sintáctica de los archivos TypeScript/TSX y la integridad del ZIP. No se pudo ejecutar un build completo de Next.js porque la instalación de dependencias agotó el tiempo disponible. El build de Vercel debe confirmarse después de subir los archivos.

## Additional polish update
- Added image lookup for books (Open Library), movies (Apple iTunes Search) and series (TVmaze). Select a returned cover/poster to save its image URL with the Personal item.
- Added debt tracking with remaining balance, cumulative partial payments and payment history stored on the finance record.
- Improved search icon visibility, content status spacing, banner contrast, Personal cover display and debt progress presentation.
- The media lookup requires an internet connection when the user searches; selected image URLs are stored in Firestore with the Personal record.
