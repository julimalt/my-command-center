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
