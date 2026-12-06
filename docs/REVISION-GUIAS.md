# Revisión y publicación de guías

La Action «07 · Proponer mejoras y nuevas guías» se ejecuta los martes a las
09:00 de Lima. También se puede iniciar desde Actions → nombre del workflow →
Run workflow. El campo de tema es opcional. Prepara hasta dos guías por ejecución,
con un máximo de una nueva. Si hay un PR de guías abierto, espera su revisión.

La prioridad de IA usa `LLM_PROVIDER_ORDER`, compartida con la aplicación.
El valor actual es Agnes, OpenCode Go, Workers AI y Mistral. Las credenciales y
modelos existentes se reutilizan. Una salida que falle validación pasa al
siguiente proveedor. Las páginas de fuentes se consultan antes de redactar y
los fragmentos del informe deben coincidir literalmente con esas páginas.

## Cómo intervenir desde GitHub

1. Abre Pull requests y la propuesta «Revisar propuesta editorial de guías».
2. Lee el motivo y las fuentes en Conversation. En Files changed verás las
   mejoras del Markdown y la evidencia en `src/data/guide-reviews/`.
3. Deja comentarios en las líneas para pedir ajustes. Puedes pedir al agente
   que aplique esas correcciones en la rama de la propuesta.
4. Cuando estés conforme y las comprobaciones estén correctas, usa Merge pull
   request y confirma. «Approve» registra tu revisión. El botón Merge integra
   el texto y dispara su publicación.
5. Si descartas la propuesta, usa Close pull request. El texto vigente continúa
   publicado y la siguiente ejecución puede investigar otra mejora.

La configuración de la automatización vive en main. Las propuestas editoriales
quedan en ramas `codex/guias-*`. El workflow que las prepara tiene permisos para
crear ramas y PRs. La integración la realiza el responsable del repositorio.

## Qué publica la integración

El Markdown integrado en main es el respaldo del contenido revisado. Cloudflare
despliega esa edición y la Action «08 · Sincronizar guías revisadas con D1»
compila los mismos artículos, actualiza solo registros diferentes y verifica
que sus contenidos coincidan. Conserva las guías existentes, sus posiciones y
las guías que solo estaban en D1. La guía económica mantiene su URL y título y
admite mejoras de contenido. El artículo completo también se guarda en D1.

Una sincronización fallida aparece en Actions. Se puede reintentar con Re-run
failed jobs o Run workflow en «08». El reintento usa el contenido más reciente
integrado en main. Los PRs incluyen evidencia para cada artículo modificado y
un hash del Markdown para detectar modificaciones posteriores. Si corriges un
texto, pide al agente actualizar también esa evidencia antes de integrarlo.

## Señales de interés y fuentes

Con `GSC_SERVICE_ACCOUNT_JSON` y `GSC_SITE_URL`, la Action puede leer consultas
agregadas de Search Console de los últimos 90 días, con tres días de margen.
La cuenta de servicio necesita acceso de lectura a esa propiedad. Sin esa
conexión, usa las especialidades presentes en las vacantes vigentes y las
identifica como necesidades inferidas. El campo de tema permite orientar una
ejecución manual sin configurar Search Console.

Apify sirve para descubrir enlaces oficiales. Si falla, se consultan las fuentes
oficiales ya enlazadas en la guía seleccionada. Sin una fuente verificable, la
propuesta se omite. El informe de Actions explica los temas omitidos. Las fuentes
admitidas y las 24 URLs iniciales están en `src/data/guide-policy.json`.

Las guías existentes se conservan mediante validación contra la base del PR.
La fecha por artículo se actualiza cuando hay un cambio de contenido respaldado
por evidencia. Las nuevas guías deben ampliar la cobertura sin duplicar temas.
