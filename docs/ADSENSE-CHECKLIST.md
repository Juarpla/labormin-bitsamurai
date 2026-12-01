# Preparación de Labormin para AdSense

Estado revisado el **1 de diciembre de 2026**. No se ha reenviado la solicitud.
Estas comprobaciones no identifican por sí mismas la causa del rechazo ni
aseguran la aprobación de Google.

## Estado vigente

- [x] Nombre público **Labormin**, operador **Socialpai**, dominio **https://labormin.com**.
- [x] Contacto público confirmado por el propietario: **labormin.com@gmail.com**.
- [x] Los enlaces de formación de las fichas abren el programa en el directorio.
- [x] Privacidad describe la preparación previa de las fichas y las cookies
  publicitarias. El 404 queda fuera del sitemap y de la publicidad.

## Guías y retirada de convocatorias

- El índice editorial reúne 24 guías en seis temas, con 25.629 palabras editoriales en total y un mínimo comprobado de 1.008 por guía. El workflow 04 verifica el mínimo de 1.000 palabras, las canónicas, los metadatos, el editor de AdSense y su presencia en el sitemap.
- Las guías se sirven completas en HTML y el índice tiene enlaces navegables por tema y por página. Cada página del índice dispone de su propia URL canónica; las canónicas de los artículos coinciden con las URLs del sitemap, incluida la barra final.
- Al vencer una oferta sale de la portada, los listados y el sitemap. Un enlace guardado abre el aviso de Labormin con HTTP 404 y accesos a convocatorias vigentes. El aviso se sirve sin anuncios ni marcado `JobPosting`.
- El workflow 01 sincroniza con D1 únicamente empleos y prácticas vigentes. `jobs-archive.json` conserva el slug, el identificador de origen cuando se conoce, las fechas de referencia y cierre disponibles y el motivo de retirada. El archivo se usa durante la ingestión para que una oferta que reaparece conserve su fecha de referencia.
- El monitor 05 verifica el sitemap dinámico, los enlaces vigentes y el aviso de retirada en producción. La publicidad sigue pausada durante el proceso de admisión.

## Search Console y AdSense — comprobación del 1 de diciembre

- Se accedió a la propiedad de dominio `labormin.com` con la cuenta confirmada del propietario. No tenía sitemaps enviados. Se enviaron `https://labormin.com/sitemap-index.xml` y `https://labormin.com/sitemap-catalog.xml`.
- Search Console confirmó «Sitemap processed successfully» para el catálogo y 691 páginas descubiertas. El catálogo contiene las 24 guías. Descubrir las URLs y enviarlas a rastreo no confirma que Google las haya indexado.
- Google aceptó las solicitudes de indexación de `/guias/` y `/guias/planeamiento-minero-ruta-profesional/`, añadiéndolas a su cola prioritaria. La guía nueva aún figuraba como desconocida para Google. El informe previo del índice usaba datos de rastreo del 7 de noviembre; se solicitó su actualización.
- El panel de AdSense del editor `ca-pub-1972487168739114` sigue mostrando «Your account wasn't approved» y permite reenviar. En esa pantalla no aparece una causa específica. No se marcó la declaración de cumplimiento ni se reenvió la solicitud durante la comprobación.
- La identificación del editor y `ads.txt` permiten verificar el sitio durante la pausa. La prueba del consentimiento y la activación de anuncios conservan los pendientes descritos más abajo.

## Catálogo revisado el 26 de octubre de 2026

- [x] Cuatro guías propias, incluida formación gratuita/económica en Perú con
  fuentes oficiales y distinción entre curso, certificado, título y bachiller.
- [x] Las 725 fichas incluyen orientación de Labormin separada del anuncio:
  contraste de requisitos, preparación según el tipo de puesto, preguntas sobre
  sueldo/ubicación/contrato y recursos de formación. No se presenta como
  requisitos ni beneficios del empleador.
- [x] Se volvieron a consultar 33 fichas de SuccessFactors, Gupy,
  SmartRecruiters y PageUp, con descripción completa y fechas respaldadas por
  su página pública. Ahora hay **36 textos completos y 689 de integridad
  desconocida**; desconocido no significa necesariamente recortado. Los tres
  textos completos anteriores no tienen fecha original precisa.
- [x] Se mantienen los avisos de integridad desconocida y el enlace al original.
  La IA solo trabaja con el texto disponible y no completa requisitos ausentes.
- [x] La extracción de microdatos conserva secciones anidadas y restricciones
  finales, excluyendo el pie de página del portal. Computrabajo y
  SmartRecruiters conservan la integridad y fecha original cuando su respuesta
  pública las respalda. Nunca se convierten metadatos sociales en texto completo.
- [x] Auditoría reproducible sin LLM ni servicios de pago:
  `node scripts/refresh-job-details.mjs` simula y `--write` aplica. No refresca
  artificialmente la fecha del feed ni altera IDs, URLs o fechas de referencia.
  Evidencias: [JOB-DETAIL-REFRESH.json](./JOB-DETAIL-REFRESH.json).
- [x] La reparación offline posterior encuentra cero exclusiones nuevas.
  Se conservan 725 ofertas activas y 899 páginas históricas fuera del sitemap.
- [x] Solo las 33 fichas con publicación original y texto completo emiten
  JobPosting. No se inventan tipo de contrato, salario ni publicación.
- [x] Se retiran los espacios manuales de las fichas y su cargador global,
  también si en el futuro se habilita publicidad en otras secciones. Recuperar
  una descripción no equivale por sí solo a aportar contenido editorial propio.

## Mantenimiento

- `pnpm build` comprueba el HTML generado, incluidas rutas y anclas internas,
  títulos y descripciones del sitemap, enlaces legales en el pie, el editor
  en la etiqueta y en `ads.txt`, y la ausencia de publicidad en fichas y en el 404.
  El workflow **04 · CI · Validar compilación** la ejecuta en PRs y cambios a `main`.
- En Cloudflare Workers Builds, conservar `pnpm build` como comando de
  compilación para que un fallo detenga el despliegue, incluidos los refrescos
  del catálogo. Si el comando actual es `pnpm astro build`, cambiarlo a
  `pnpm build`. [Configuración de Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).
- El workflow **05 · Producción · Verificar labormin.com** comprueba la portada,
  las páginas legales, `ads.txt`, `robots.txt` y el sitemap a las 08:00 de Perú
  y bajo demanda. Si el fallo persiste tras los reintentos, la ejecución muestra
  la URL y el motivo. Los enlaces externos se revisan manualmente.

## Consentimiento y publicidad

**La carga publicitaria está desactivada globalmente**, con
`PUBLIC_ADSENSE_ENABLED=false` y estado apagado por defecto. Se aplica tanto al
cargador como a las unidades manuales. En producción no se muestran espacios
vacíos de publicidad; en desarrollo siguen disponibles para probar el diseño.
La política de privacidad y el pie explican la pausa.

Se mantienen la etiqueta `google-adsense-account` con
`ca-pub-1972487168739114` y `public/ads.txt` con el mismo editor para verificar
el sitio **sin solicitar anuncios**. La guía de Google admite esos métodos y
permite elegir una CMP después de solicitar revisión.
[Conexión y revisión del sitio](https://support.google.com/adsense/answer/7584263?hl=es).

La primera inspección mostró «Your account wasn't approved» sin acceso a
«Privacidad y mensajes». Después de que el propietario completara la conexión
del sitio, el 26 de octubre de 2026 el panel ya permite acceder a los mensajes.
Se encontró un mensaje europeo publicado desde septiembre para labormin.com.
Se corrigieron y publicaron su URL de privacidad (https://labormin.com/privacy/),
idioma predeterminado español y botón «No consentir» en todas sus regiones.
Se desactivó la optimización que alternaba el mensaje estándar y limitado para
comprobar una variante estable. El mensaje de goatlab.win no se modificó.
La publicación en el panel no prueba carga real ni aprobación del sitio.
En Settings se observaron 198 proveedores comunes incluidos automáticamente,
cobertura de mensajes de respaldo activada, interés legítimo habilitado por
defecto, cero finalidades propias y Consent Mode desactivado. Se documentaron
sin alterar ajustes que afectan también a otros sitios de la cuenta.

La ruta `/comprobar-consentimiento/` está fuera del sitemap y lleva `noindex`.
Solo tras una acción explícita carga la etiqueta oficial de Google, con
`pauseAdRequests=1` fijado antes de cargarla y sin reanudar solicitudes ni
crear unidades. Es una excepción de diagnóstico a la ausencia de cargadores;
las páginas públicas habituales conservan la pausa global. Permite observar
el mensaje y revisar la decisión sin habilitar monetización.
La primera prueba real no mostró el mensaje ni su API en Chromium/WebKit
limpios y Brave. Solo se observaron scripts de Google, sin peticiones de
anuncios ni Funding Choices; los flujos de decisiones siguen pendientes.
Evidencia y límite de la prueba: [CONSENT-LIVE-CHECK.md](./CONSENT-LIVE-CHECK.md).

No se añade un banner propio para simular una CMP certificada. El pie mantiene
preparada la API `googlefc` de revocación y solo muestra el control cuando la
herramienta está disponible. Inicializar su cola no carga una CMP ni recoge
consentimiento. Los anuncios limitados tampoco equivalen a ausencia de cookies.
La investigación y las fuentes están en
[CONSENT-RESEARCH.md](./CONSENT-RESEARCH.md).

### Antes de reactivar publicidad

- [x] Publicar el mensaje europeo de Google con español, URL de privacidad y
  opciones de consentir, no consentir y gestionar preferencias.
- [ ] Verificar proveedores y cobertura aplicable. Google exige CMP certificada para
  anuncios personalizados en EEE, Reino Unido y Suiza; Perú como público editorial
  no excluye visitas desde esos territorios.
- [ ] Probar aceptar, rechazar, persistencia y revocar en el dominio real,
  escritorio y móvil. Probar solicitudes de red, no solo el aspecto del aviso.
- [ ] Habilitar la publicidad únicamente después de esas comprobaciones.
- [ ] Para unidades manuales, configurar IDs numéricos reales en
  `PUBLIC_ADSENSE_SLOTS`. Nunca usar los nombres internos como IDs de cuenta.
  Las fichas indexables de programas de Formación usan `formacion-detail-top-1`,
  `formacion-detail-side-1`, `formacion-detail-side-2`,
  `formacion-detail-bottom-desktop-1` y `formacion-detail-bottom-mobile-1`.

La revisión del sitio y la activación de anuncios son pasos distintos. La pausa
no obliga a esperar por un panel inaccesible para solicitar revisión; evita
servir publicidad con una configuración de consentimiento no comprobada.

## Antes de volver a enviar

- [x] Revisar en móvil y escritorio las fichas con texto completo y desconocido,
  los enlaces de formación, privacidad y la navegación.
- [x] Comprobar build, pruebas y enlaces internos; meta del editor y ads.txt;
  ausencia de carga/unidades/solicitudes publicitarias durante la pausa.
- [ ] **Leer el motivo exacto del correo de rechazo.** El panel sigue mostrando
  una explicación genérica. No se atribuye automáticamente a contenido, CMP u
  otra causa no demostrada. No se accedió al correo del propietario.
- [x] Identificar al operador y el contacto público con los datos confirmados.
- [ ] Solicitar revisión cuando el propietario decida hacerlo, atendiendo al
  motivo específico de Google. Ninguna cantidad de artículos u ofertas, ni una
  espera fija, garantiza admisión.

## Validación de esta actualización

- `pnpm test`: 22 pruebas, con regresiones de secciones finales, contenedores
  incompletos, páginas con varios puestos y publicidad apagada por defecto.
- `pnpm build` y `pnpm check:built`: 725 fichas con orientación, 33 JobPosting,
  899 históricas excluidas, enlaces internos correctos y publicidad pausada.
- `pnpm visual`: Chromium y WebKit en 375, 768 y 1280 px; capturas en
  `screenshots/` e inspección de las superficies modificadas.
- `pnpm verify:site`: texto desconocido/completo, privacidad y guías en móvil y
  escritorio; sin overflow, filtros, drawer y estados IA con respuestas simuladas
  (no se llama a un proveedor de pago); no se permiten peticiones publicitarias.

## Historial y comprobaciones anteriores

Las versiones `9556f0b` y `5634679` publicaron mejoras editoriales, de contacto y
fiabilidad. La reparación del feed del 26/10 partió de 833 registros: permanecen
725, con 104 exclusiones por elegibilidad sin evidencia suficiente y 4 por
contenido insuficiente. No significa que esos 108 empleos estuvieran cerrados.
El informe original está en [JOB-FEED-REPAIR.json](./JOB-FEED-REPAIR.json).

Se verificaron las cinco ejecuciones diarias recientes del refresco, todas
exitosas; el retraso estaba en la copia local, no en el cron demostrado.
[Ejemplo del 26/10](https://github.com/Juarpla/labormin-bitsamurai/actions/runs/40299311934).
`www.labormin.com` no resolvía; el dominio canónico sin www funciona. El alias y
su redirección son una mejora de dominio opcional.

## Fuentes oficiales

- [Rechazo de cuenta y contenido original](https://support.google.com/adsense/answer/81904?hl=es).
- [Requisitos para participar](https://support.google.com/adsense/answer/9724?hl=es).
- [Privacidad de AdSense](https://support.google.com/adsense/answer/1348695?hl=es).
- [CMP certificada y territorios](https://support.google.com/adsense/answer/13554116?hl=es).
- [API de privacidad y revocación](https://developers.google.com/funding-choices/fc-api-docs).
- [Conectar y verificar el sitio](https://support.google.com/adsense/answer/7584263?hl=es).
- [Marcado JobPosting](https://developers.google.com/search/docs/appearance/structured-data/job-posting?hl=es).
