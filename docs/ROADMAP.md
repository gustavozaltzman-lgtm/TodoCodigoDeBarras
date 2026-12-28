# Roadmap y estado del proyecto

> Este archivo es la fuente de verdad del plan del proyecto. Si una sesión de
> Claude Code se corta o reinicia, leé este documento antes de asumir que hay
> que volver a planificar desde cero. Actualizalo al cerrar cada fase o al
> completar un bloque de trabajo importante dentro de una fase.

## Qué es este proyecto

Sitio web para una empresa que comercializa productos y soluciones de
identificación / código de barras. Fase 1 = sitio corporativo + catálogo +
generación de leads, **sin venta online todavía**. El modelo de datos y la
arquitectura están pensados para evolucionar a e-commerce en Fase 2 sin
reconstruir nada.

Principio rector: construir lo necesario para hoy sin bloquear el crecimiento
de mañana. No sobreingeniería, no infraestructura sin razón clara.

## Decisiones de arquitectura ya tomadas (no rediscutir sin motivo)

- **Hosting/frontend:** Next.js (App Router) en Vercel. Server Components,
  Route Handlers y Server Actions.
- **Base de datos:** PostgreSQL en Neon.
- **ORM:** Drizzle (elegido por integración directa con Neon, type safety y
  simplicidad de migraciones vs. Prisma).
- **Render:** no se usa en Fase 1. Se incorpora únicamente si aparece una
  necesidad real de workers/procesos persistentes/sincronización externa.
- **Panel de administración:** propio (dentro de la app), no CMS headless.
  Vive en `/admin`, autenticado con sesión propia (`lib/auth`).
- **Archivos (imágenes/PDFs):** Vercel Blob. Neon solo guarda URLs y metadata,
  nunca el binario.
- **Estado de publicación:** enum `publication_status` (`draft`, `published`,
  `hidden`, `archived`) aplicado a productos, categorías y marcas.
- **WhatsApp:** número centralizado en `lib/config/site.ts`
  (`NEXT_PUBLIC_WHATSAPP_NUMBER`), nunca hardcodeado en componentes.
- **Arquitectura de código:** feature-based. Cada dominio en
  `features/<dominio>/{queries.ts, admin-queries.ts, actions.ts}` +
  validación en `lib/validation/<dominio>.ts`.

## Estado de fases

### Fase 1A — Fundación técnica — ✅ Hecho
Next.js, TypeScript estricto, Tailwind, Neon, Drizzle, migraciones, variables
de entorno, base del sistema de diseño ("Trust & Authority").

### Fase 1B — Sitio corporativo — ✅ Hecho
Header, footer, navegación, Home, Empresa, Contacto, responsive.

### Fase 1C — Catálogo — ✅ Hecho
Categorías, subcategorías, marcas, listado de productos, búsqueda, filtros.

### Fase 1D — Productos — ✅ Hecho
Página individual, galería, especificaciones, documentos, productos
relacionados, SEO básico de producto.

### Fase 1E — Panel de administración — ✅ Hecho
Auth admin, gestión de productos/categorías/marcas, imágenes, documentos,
estados de publicación, destacados, control de contenido visible.

### Fase 1F — Leads y contacto — ✅ Hecho
Formularios reutilizables, tabla `inquiries`, WhatsApp contextual (producto/
categoría/general), notificaciones de leads nuevos, honeypot anti-spam.

### Fase 1G — SEO, performance y producción — 🔄 En curso

**Hecho:**
- `app/sitemap.ts` — dinámico, lee categorías/marcas/productos/páginas legales
  publicados de Neon (no hardcodeado).
- `app/robots.ts` — permite todo salvo `/admin`, referencia el sitemap.
- `metadataBase` en `app/layout.tsx`.
- `canonical` en todas las páginas públicas (incluye `/privacidad` y `/terminos`).
- `noindex, nofollow` en todo `/admin` (`app/admin/layout.tsx`).
- JSON-LD `Organization` global y `BreadcrumbList` en producto/categoría, vía
  `lib/seo/jsonld.ts`. `Organization` con logo (`/brand/logo-512.png`).
- **ISR/`revalidate`:** Home `revalidate = 3600` (antes era 100% estático sin
  refrescar nunca); producto y marca `revalidate = 300` (⚠️ en realidad NO
  funcionaba sin `generateStaticParams`: Next 16 las renderizaba en cada
  visita, corregido en la auditoría de performance, ver abajo; antes: ISR on-demand, sin
  `generateStaticParams` — cachean tras el primer request). Catálogo y
  categoría se quedan dinámicos (`ƒ`) porque usan `searchParams` para
  filtros/orden — Next los fuerza a dynamic rendering, `revalidate` no aplica
  ahí. Las actions de publicar/editar/borrar producto, categoría y marca ahora
  además llaman `revalidatePath("/")` para que Home (destacados/categorías/
  marcas) se actualice al instante y no dependa solo del revalidate horario.
- **LCP:** `priority` en la primera imagen de cada grilla de productos (Home
  destacados, `/catalogo`, `/catalogo/[categorySlug]`, `/marcas/[slug]`) vía
  prop `priority` en `ProductCard`. La galería de producto ya tenía `priority`
  en la imagen principal desde antes.
- **Rate limiting** en `submitInquiryAction`: se agregó columna
  `inquiries.ip_address` (migración `drizzle/0001_happy_sandman.sql`,
  aplicada en Neon) + índice compuesto `(ip_address, created_at)`. Máx. 3
  consultas cada 10 minutos por IP; se suma al honeypot existente, sin traer
  infraestructura nueva (Redis/Upstash).
- **Legales:** `/privacidad` y `/terminos` (estáticas, con canonical y
  enlazadas desde el footer). Contenido redactado a medida para este negocio
  (sin venta online, formulario de consultas, WhatsApp) siguiendo la
  estructura habitual de este tipo de páginas en Argentina (Ley 25.326).
  Razón social, CUIT y domicilio ya cargados (ver "Datos de la empresa" en
  Fase 1H); la jurisdicción quedó como "tribunales ordinarios competentes"
  sin especificar plaza, decisión que conviene validar con un abogado.

- **Headers de seguridad:** CSP estricta con nonce dinámico por request
  (`proxy.ts` — necesario porque Next.js inyecta scripts inline para
  hidratar RSC; una CSP estática sin nonce rompe la app por completo,
  verificado en `npm run start`) + `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` en
  `next.config.ts`.
- **OG image fallback:** `app/opengraph-image.tsx`, generada con
  `next/og` (sin assets externos), se usa automáticamente cuando una
  página no define su propia imagen (ej. producto sin fotos).

**Pendiente:**
1. Checklist de producción: confirmar `NEXT_PUBLIC_SITE_URL` en Vercel
   (prod vs preview — hoy cae al fallback de `VERCEL_URL` si no está
   seteada). Necesita el dominio real, no se puede resolver sin ese dato.

**Explícitamente fuera de alcance en 1G:** Render (sigue sin razón técnica),
CAPTCHA (honeypot + rate limiting alcanza), cambios al modelo de datos de
producto (eso quedó documentado como P0 de Fase 1H, abajo).

### Fase 1H — Auditoría AIDC (SEO/AEO/GEO + arquitectura de catálogo) — 🔄 En curso

Auditoría completa entregada como artifact (equipo Technical SEO + AEO/GEO +
Information Architect + CRO). El roadmap completo (con archivos afectados)
vive en el informe; acá el resumen para no tener que reabrirlo:

**Hecho:**
- **Carga masiva desde Excel (piloto):** modelo de producto extendido con
  `sku`, `price`, `cost_price` (interno, no se muestra en ningún lado
  público todavía) y `currency` (default `USD`, confirmado con el usuario)
  — migración `drizzle/0005_redundant_stranger.sql` aplicada en Neon, con
  índice único en `sku`. Se cargó un piloto de 14 SKUs desde
  `tcb-280826.xlsx` (157 filas totales, resto pendiente hasta validar este
  piloto): los 5 productos ya existentes se actualizaron con su sku/precio/
  disponibilidad real, y se sumaron 9 productos nuevos — 3 insumos
  genéricos sin marca (rollo de etiquetas OPP, ribbon de resina, etiqueta
  RFID — specs parseadas del título, sin foto por no tener marca) y 6
  productos de marca con specs, foto y ficha técnica reales investigadas en
  la web oficial del fabricante (Epson TM-T20III, Topaz T-LBK750-BHSB-R,
  Zebra ZC100, Honeywell EDA52, Bluebird RFR901). El repuesto Zebra ZT420
  (cabezal térmico) se cargó sin foto ni ficha — no se encontró una fuente
  oficial de Zebra para ninguna de las dos, incluida a propósito la debilidad
  del dato en vez de usar una imagen de un reseller. Marcas nuevas creadas:
  Epson, Topaz, Honeywell, Bluebird. Categorías nuevas: Impresoras >
  Tarjetas, Insumos y Consumibles > Etiquetas RFID e Insumos y Consumibles >
  Repuestos y Accesorios. Precio cargado; hoy se muestra como "USD X + IVA"
  (ver "Precios en el admin" abajo).
- Catálogo real cargado (contenido, no código — vía scripts puntuales
  contra Neon, no viven en el repo): marcas **Zebra** y **TSC** (publicadas);
  5 categorías top-level — **Impresoras** (con subcategorías Escritorio e
  Industriales), **Computadoras móviles**, **Escáneres de códigos de
  barras**, **RFID** e **Insumos y Consumibles** (con subcategorías Ribbons
  y Etiquetas). **11 productos publicados** en esa primera carga (hoy son 63, ver abajo), todos con specs técnicas reales
  de datasheets oficiales y ficha técnica enlazada como documento
  descargable:
  - Zebra: **ZT411** (impresora industrial), **TC22** (cómputo móvil),
    **DS2208** (escáner), **FX9600** (lector RFID fijo), **2300 Wax** y
    **5095 Resin** (ribbons), **Z-Select 4000D** (etiqueta térmica directa)
  - TSC: **TE200**, **TE210** (impresoras de escritorio), **MB241T**,
    **MH241T** (impresoras industriales)
  10 de los 11 tienen foto real del fabricante (autorización del usuario:
  partner de Zebra y empleado de TSC) subida a Vercel Blob. La Z-Select
  4000D quedó **sin foto a propósito** — no se pudo confirmar con certeza
  la URL de imagen del SKU exacto (rollo de etiqueta, no el de recibo) y
  se prefirió no usar una imagen que pudiera representar mal el producto.
  `BLOB_READ_WRITE_TOKEN` estaba vacío en `.env.local` (store de Vercel
  Blob nunca conectado) — se configuró con el store real del proyecto
  (`store_TQOXSBd82945TTXP`) y el usuario confirmó que la misma variable
  ya está cargada en Settings → Environment Variables del proyecto en
  Vercel (production) — el admin puede subir imágenes nuevas desde el
  sitio desplegado.
  No se cargó ninguna relación `compatible` ribbon↔etiqueta todavía: la
  Z-Select 4000D es térmica directa (no usa ribbon), así que vincularla
  con los ribbons sería una afirmación técnica incorrecta. Falta cargar
  una etiqueta sintética apta para transferencia térmica para poder armar
  esa relación de verdad.
- Tarjetas de categoría con ícono en Home (`components/layout/category-icon.tsx`),
  idea tomada de barcodesinc.com — reemplaza las tarjetas de solo texto.
- Fix de contraste: `--color-border` era casi idéntico a `--color-muted`,
  los inputs de formulario eran invisibles hasta el foco. Corregido en
  `app/globals.css` + `bg-white` explícito en inputs
  (`components/forms/inquiry-form.tsx`, `components/admin/form-styles.ts`).
- **P0 — modelo de producto extendido:** `mpn`, `condition`
  (new/refurbished/used), `availability` (in_stock/out_of_stock/preorder/
  discontinued) en `products`, y valor `compatible` agregado a
  `relationship_type` (antes solo `related`/`accessory`). Migración
  aplicada en Neon, conectado a formulario admin, validación Zod y JSON-LD
  de producto (`mpn`). `Offer` se agregó después, junto con los precios públicos
  (ver "Precios en el admin" abajo).
- **P1 — cantidad/volumen en leads:** columna `inquiries.quantity`
  (texto libre: "2 cajas", "500 unidades"), conectada a formulario público,
  validación, notificación por email y tabla de admin.
- **P1 — `FAQPage` técnico:** helper `faqPageJsonLd` en `lib/seo/jsonld.ts`
  + componente `CategoryFaq`, aplicado en las 6 categorías con contenido.
  Contenido factual sobre estándares de la industria (dpi, térmica directa
  vs. transferencia, ribbon cera/cera-resina/resina, IP rating,
  MIL-STD-810H, lector 1D vs. 2D, RFID UHF vs. HF, EPC Gen2) — deliberadamente
  sin afirmaciones sobre el negocio, solo definiciones técnicas verificables.
- **P1 — hub de Recursos Técnicos** (`/recursos`): lista fichas técnicas y
  manuales de productos publicados, agrupados por marca, derivado de
  `product_documents` (dato real ya cargado, no fabricado). Enlazado desde
  el footer y el sitemap.

- **Sprint de optimización B2B (pre-publicación):**
  - **Fix crítico de catálogo:** `getCatalogProducts` (`features/products/queries.ts`)
    filtraba por igualdad exacta de `categories.slug`, pero los productos
    cuelgan de la *subcategoría* (ej. "Industriales"), no de la categoría
    top-level ("Impresión") — por eso `/catalogo/impresion` devolvía 0
    resultados aunque hubiera productos. Ahora resuelve la categoría pedida
    + sus hijas directas y filtra por `inArray(categoryId, [...])`.
  - **Rediseño de Hero (Home):** mismo título/subtítulo, pero ahora con
    fondo real (`warehouse-hero.jpg`) + overlay oscuro (45%) y una
    composición 2×2 con fotos reales de producto (impresora ZT411, escáner
    DS2208, cómputo móvil TC22, lector RFID FX9600) en vez de solo texto —
    sin generar imágenes nuevas, reusa fotos ya cargadas del catálogo.
  - **Categorías reestructuradas** para escalar: Impresoras→**Impresión**,
    Escáneres→**Captura de Datos**, Computadoras móviles→**Movilidad**,
    Insumos y Consumibles→**Consumibles**, RFID sin cambios. Se agregó
    **Identificación / Biometría** (categoría nueva, vacía, para cuando haya
    productos de esa línea) y la subcategoría **Impresoras RFID** dentro de
    Impresión (también vacía, para impresoras/codificadoras RFID a futuro).
    Slugs cambiaron — sin problema porque el sitio no está publicado
    todavía; si ya estuviera indexado habría que agregar redirects.
  - **Diferencial B2B** (asesoramiento técnico, stock y disponibilidad,
    soporte post-venta) pasó de ser un detalle chico dentro del hero oscuro
    a su propia sección en tarjetas, inmediatamente debajo del hero.
    Reemplaza a `components/layout/trust-badges.tsx` (eliminado, quedó sin
    uso).
  - **"Soluciones por Industria":** bloque nuevo en Home + dropdown
    "Soluciones" en el header (desktop con hover, mobile como submenú) +
    5 páginas nuevas `/soluciones/[slug]` (Logística y Depósitos, Retail y
    Punto de Venta, Manufactura e Industria, Salud y Laboratorios, Control
    de Activos) con `generateStaticParams`, breadcrumb JSON-LD y entrada en
    el sitemap. Contenido (título + descripción corta) provisto
    directamente por el cliente en `lib/content/industry-solutions.ts` — no
    inventado, así que no aplica la reserva de "inventar capacidades" que
    tenía este ítem antes.
  - **CTAs de producto:** "Solicitar cotización" / "Consultar por
    WhatsApp" pasaron a ser 3 botones — "Solicitar cotización por volumen",
    "Consultar asesoramiento técnico" (ambos scrollean al formulario) y
    "Contactar por WhatsApp" — más explícitos para B2B. El selector de
    Cantidad/Volumen en el formulario de consulta ya existía de antes.
  - **Pendiente de este sprint:** reemplazar el logo del header por un
    archivo `public/logo.svg` (monograma TCB circuito/RFID) — el usuario lo
    mencionó como "ya cargado" pero el archivo no existe en el repo, así
    que el header sigue usando el `LogoMark` SVG hecho a mano que ya había.

- **Sprint de conversión B2B (lead scoring + calidad de contenido):**
  - **Pasada ortográfica/lingüística:** varios specs y descripciones del
    piloto de productos cargado en el sprint anterior tenían acentos
    faltantes (`identificacion`, `termica`, `bateria`, etc. — bug propio,
    no del usuario) y un término en inglés sin traducir ("corded" en la
    ficha del Zebra DS2208). Corregido en Neon (specs y descripciones) y en
    `lib/config/site.ts` (meta description del sitio).
  - **WhatsApp contextual y CTAs:** el mensaje de WhatsApp por producto
    (`whatsappMessages.product` en `lib/config/site.ts`, también usado como
    default del formulario en `components/forms/inquiry-form.tsx`) ahora
    dice explícitamente "consultar disponibilidad y cotización por volumen
    del equipo [nombre]" en vez de un genérico "quisiera más información".
    CTAs pasivos renombrados: header "Solicitar cotización" →
    **"Pedí tu Cotización"**, hero secundario "Solicitar información" →
    **"Solicitar Asesoramiento B2B"**.
  - **Lead scoring en el formulario de consulta:** dos campos nuevos —
    "¿Qué estás buscando?" y "¿Para qué sector o aplicación?" — con
    opciones fijas (no texto libre) definidas en
    `lib/content/lead-scoring.ts`, migración `0006_confused_toxin.sql`
    (`inquiries.interest`, `inquiries.sector`). Se ven en el admin
    (`/admin/consultas`, como badges) y en el email de notificación de
    lead nuevo.
  - ~~Placeholders legales~~ — resueltos, ver "Datos de la empresa".

- **Contraste con el prompt de auditoría SEO/AEO de 20 fases** (enfoque
  100% hardware AIDC, sin software ni servicios operativos):
  - *Ya cubierto:* sitemap/robots/canonical/noindex de admin, JSON-LD
    `Organization`, `Product` (ahora con `sku`, `category` y las specs
    reales como `additionalProperty`), `BreadcrumbList` y `FAQPage` (ahora
    también en Consumibles, Ribbons y Etiquetas), hub `/recursos` con
    datasheets, ISR y `priority` en imágenes (LCP), categorías vacías
    ocultas, redirects de slugs viejos, ALT descriptivo en todas las
    imágenes de producto, nombres/specs con acentos, descripción corta en
    todos los productos publicados, descripción y SEO description en todas
    las categorías.
  - *Bloqueado, falta dato real del cliente* (no se inventa; marcar
    `[INFORMACIÓN A SOLICITAR AL CLIENTE]`): teléfono y horario (para
    `LocalBusiness` y Google Business Profile); detalle del servicio técnico
    (marcas que atiende, tipos de reparación, plazos); certificaciones o
    partnerships con fabricantes (el cliente confirmó que no hay);
    ~~`Offer`~~ (resuelto: se muestran precios USD + IVA); logo para `Organization`; dominio
    definitivo (`NEXT_PUBLIC_SITE_URL`).
  - *No hecho todavía (contenido o research externo):* guías
    `TechArticle`/`HowTo`, buscador de compatibilidad insumo↔impresora,
    comparador, análisis de competencia, medición real de Core Web Vitals
    sobre el dominio en producción, casos de éxito por industria.

- **Auditoría UI/UX (etapas 1 y 2 de 4):**
  - *Etapa 1 — base visual y móvil:* tablas de specs con scroll horizontal
    propio, botón de WhatsApp con safe-area (y oculto en la ficha de
    producto en mobile, donde la barra de cotización fija ya lo incluye),
    paginación y filtros con objetivos táctiles de 44 px, `loading.tsx`
    (esqueletos) en catálogo y ficha.
  - *Etapa 2 — ficha moderna:* menú de secciones fijo (anclas, no pestañas
    que ocultan contenido, para no perder texto indexable), "Complementá
    tu solución" / "Compatible con" desde `product_relationships`,
    "También puede interesarte" (misma categoría), barra de cotización fija
    en mobile/tablet. 24 relaciones accesorio/compatible cargadas en Neon
    a partir de los títulos del Excel (fundas, grips, baterías, cabezales,
    soporte RFD40); no se ven hasta publicar esos productos (hoy en
    borrador).
  - *Etapa 3 — herramientas dinámicas:*
    - **Buscador instantáneo** en el header (`components/layout/search-panel.tsx`
      + Server Action de solo lectura `features/products/search-actions.ts`,
      sin rutas de API nuevas): resultados en vivo con foto y marca,
      máx. 6, solo productos publicados, nunca precio ni borradores.
      La búsqueda (también la de `/catalogo`) ahora es por palabras y mira
      nombre, descripción corta, modelo, MPN y marca.
    - **Filtros técnicos por categoría** (`features/products/facets.ts`):
      tecnología, resolución y conectividad en impresoras; 1D/2D y conexión
      en lectores; tipo y color en ribbons; material en etiquetas. Salen de
      las specs reales cargadas, con conteo por opción, y solo aparecen las
      opciones que tienen productos. Los filtros de marca, orden y búsqueda
      se aplican al cambiar, sin botón. Dependen de que las etiquetas de
      specs sigan la convención (`Resolución`, `Método de impresión`,
      `Tipo`, `Material`, `Color`, `Conectividad`/`Puertos`/`Interfaz`).
    - **Comparador** de hasta 3 equipos (`/comparar`, noindex): botón
      "Comparar" en cada tarjeta, barra flotante, tabla lado a lado con
      las filas que difieren resaltadas. La selección vive en el
      navegador del visitante (localStorage).
    - Accesorios/repuestos publicados: Zebra y TSC no publican fotos
      oficiales sueltas (solo revendedores, que no se usan). Se
      extrajeron de la guía oficial de accesorios TC22/TC27 de Zebra las
      fotos de 4 piezas (funda, protector de pantalla, pistol grip y el
      kit grip + funda); las demás (accesorios TC21/TC26, soporte RFD40 y
      cabezales) siguen sin foto porque las de la guía son de muy baja
      resolución o la guía no trae fotos. A todos se les cargó el número de
      parte oficial y la guía de accesorios de Zebra como documento (en
      inglés). Las fotos faltantes se pueden subir desde el panel
      (Imágenes del producto) cuando haya material propio o del portal de
      partners de Zebra.
  - *Etapa 4 — lista de cotización multi-producto:* botón "Agregar a mi
    lista" en la ficha, ícono con contador en el header y panel lateral en
    2 pasos (productos y cantidades, luego datos de contacto). Un solo
    envío (`submitQuoteAction` en `features/inquiries/actions.ts`) crea UNA
    consulta de tipo cotización con todos los ítems en el mensaje; los
    nombres se toman de la base por slug (el navegador solo manda slug y
    cantidad), máx. 20 productos, mismo honeypot y límite por IP que el
    formulario de contacto. Alternativa: enviar la misma lista por
    WhatsApp. Sin cambios de esquema. Probado de punta a punta en un
    navegador contra la base real (pedido de prueba borrado después).
  - *Selector de insumos por impresora* (`/insumos`,
    `features/supplies/compat.ts`): se elige la impresora y se comparan las
    medidas que publica SU ficha (ancho de etiqueta, ancho/núcleo/largo de
    cinta) contra las de cada ribbon y etiqueta publicados. No declara
    "compatible" por inferencia: muestra qué se verificó (✓), qué no
    cumple y por qué (✕), y lista aparte lo que no tiene medidas cargadas.
    Cierra con un recordatorio de lo que hay que confirmar en el manual
    (lado de tinta OUT/IN, material, diámetro exterior del rollo). No
    guarda relaciones en la base: se calcula en vivo, así que se actualiza
    solo al publicar insumos o cargar specs. Entradas: ficha de cada
    impresora con medidas, categorías de consumibles, footer y sitemap.
    Depende de la convención de etiquetas de specs (`Ancho de etiqueta`,
    `Ancho de medio`, `Ancho de ribbon`, `Cinta (ribbon)`, `Largo máximo de
    ribbon` en impresoras; `Ancho`, `Largo`, `Diámetro de core` en
    insumos). Hoy solo 5-6 impresoras tienen medidas cargadas y casi todos
    los insumos siguen en borrador, así que el selector gana valor al
    publicarlos.
  - *Pendiente:* publicar los insumos (ribbons y etiquetas, hoy en
    borrador) y cargar medidas en más impresoras; "Agregar a mi lista"
    directo desde las tarjetas del catálogo (hoy solo en la ficha);
    filtros de Movilidad y RFID (faltan specs homogéneas). El enlace de
    cada producto dentro del pedido usa `NEXT_PUBLIC_SITE_URL`: hasta
    definir el dominio apunta a la dirección provisoria.

- **Datos de la empresa (nov. 2026):** SZNET SA, CUIT 30-70760662-9,
  Pizarro 5201, CABA (CP 1440), cargados en `companyInfo`
  (`lib/config/site.ts`), que es la fuente única para legales, footer,
  contacto y datos estructurados. `Organization` suma `legalName`,
  `taxID`, `address` y un `contactPoint` con el WhatsApp comercial (único
  teléfono publicado); se dejó `Organization` y no `LocalBusiness` porque
  no está confirmado que haya atención al público ni se tiene el horario.
  Legales actualizados (responsable del tratamiento, datos que recopila el
  formulario con rubro/sector y lista de cotización, fecha). Nueva página
  `/servicio-tecnico` (servicio técnico propio, con `Service` JSON-LD,
  formulario con interés "Servicio técnico", enlace a repuestos y
  accesorios), en el header, footer y sitemap. El menú de escritorio pasa
  a mostrarse desde 1024 px (antes 768 px) porque con un enlace más y los
  íconos de búsqueda y lista no entraba en tablet vertical.

- **Panel de administración — orden por columna:** los títulos de columna
  de Productos, Marcas, Categorías y Consultas son links que ordenan por
  `?sort=<columna>&dir=asc|desc` (`lib/admin-sort.ts`,
  `components/admin/sortable-th.tsx`). Productos ordena en la consulta SQL
  (la lista está paginada, ordenar solo la página visible sería engañoso),
  con vacíos al final y desempate estable; el resto ordena en memoria.
  Las columnas válidas son una lista cerrada, no se usa el valor de la URL
  en el SQL.

- **Contacto y Soluciones (30/11/2026):** email comercial
  **todocodigodebarras@gmail.com** y teléfono/WhatsApp **+54 9 11 2271-5561**
  (mismo número) cargados en `companyInfo`; se muestran en Contacto,
  footer y política de privacidad, y van en `Organization` JSON-LD
  (`contactPoint` con teléfono y email). El WhatsApp ya no depende de la
  variable `NEXT_PUBLIC_WHATSAPP_NUMBER`. Las notificaciones de leads siguen
  yendo a `LEADS_NOTIFICATION_EMAIL` (Vercel); nueva `LEADS_FROM_EMAIL` para
  el remitente. Las páginas **Soluciones por industria quedaron ocultas**
  (decisión del usuario, etapa posterior): bandera `SOLUTIONS_ENABLED =
  false` en `lib/content/industry-solutions.ts` quita el menú, el bloque de
  Home y el sitemap, y las URLs responden 404; con `true` vuelve todo.
  Con teléfono ya cargado, `LocalBusiness` sigue bloqueado solo por el
  horario y por confirmar atención al público.
  **Pendiente:** `LEADS_NOTIFICATION_EMAIL` se cambió en Vercel a
  `todocodigodebarras@gmail.com`, pero el remitente de prueba de Resend solo
  entrega al dueño de la cuenta: falta verificar el dominio en Resend
  (DNS en Hostinger) y cargar `LEADS_FROM_EMAIL`. Hasta entonces los avisos
  pueden no llegar; las consultas quedan guardadas en `/admin/consultas`.

- **Precios en el admin (dic. 2026):** el formulario de producto ahora edita
  SKU, moneda (USD/ARS), precio de lista, costo y **coeficiente de IVA**
  (columna nueva `products.vat_coefficient`, `numeric(5,3)`, migración
  `drizzle/0007_modern_silver_fox.sql` aplicada en Neon; 1,21 = 21 %,
  1,105 = 10,5 %, null = sin definir), con el precio con IVA calculado en
  vivo; y la lista de Productos tiene columna Precio ordenable.
  **Precios públicos (decisión del usuario):** se muestra el precio de lista
  en USD + IVA en tarjetas (Home, catálogo, categoría, marca, relacionados) y
  en la ficha (`components/catalog/product-price.tsx`); sin precio dice
  "Consultar precio". La leyenda (dólar BNA, tipo vendedor, cierre del día
  anterior a la fecha de facturación) va una sola vez en el pie del sitio y
  en Términos. El JSON-LD de producto incluye `Offer` (sin IVA). El costo
  nunca se publica. **Corrección (dic. 2026):** del Excel, `precio_valor1` es el
  precio de venta SIN IVA y `precio_valor2` el precio CON IVA (antes se había
  cargado valor1 como costo y valor2 como precio, lo que duplicaba el IVA).
  Recargados 140 productos: `price` = valor1, `cost_price` = null (el costo
  real no se conoce) y `vat_coefficient` = valor2/valor1 (1,105 en 42, 1,21
  en 99). Sin coeficiente por no coincidir con ninguna alícuota: SKU 4004,
  4030, 4099 (y 4091, valor 1,109).

- **Categorías padre (dic. 2026, pedido del usuario):** las categorías pasan
  a un solo nivel y cada producto puede estar en varias (tabla
  `product_categories`, columna `categories.show_in_menu`, migración
  `drizzle/0008_absent_reavers.sql` aplicada en Neon, solo agrega). Las 8 ex
  subcategorías son categorías padre fuera del menú. ABM en
  `/admin/categorias` y alta rápida desde la ficha del producto
  (`components/admin/category-picker.tsx`). Las notas de este documento que
  hablan de subcategorías quedaron como historia.

- **Stock en lugar de disponibilidad (dic. 2026, pedido del usuario):**
  columna `products.stock` (migración `drizzle/0009_dry_lockheed.sql`, aplicada
  en Neon). El sitio muestra "En stock" (>= 1) o "Consultar stock" (0,
  negativo o vacío), nunca la cantidad (`lib/stock.ts`,
  `components/catalog/stock-badge.tsx`). `availability` queda sin uso. Los
  stocks arrancan vacíos: no se cargan del Excel.

- **Legibilidad del naranja sobre fondos oscuros (30/11/2026):** la clase
  `.eyebrow` (`app/globals.css`) estaba fuera de `@layer`, así que su color
  (`--color-accent`, naranja oscuro) pisaba a las utilidades de Tailwind
  (`text-orange-400`, `text-slate-*`) y los títulos chicos del hero, de
  "Destacados" y del footer se veían oscuros en el celular. Ahora está en
  `@layer components` y esos textos usan `text-orange-400`; el eyebrow del
  hero sube a 0,8 rem en seminegrita y los botones "Ver catálogo" (hero y
  Empresa) usan `bg-orange-600` para destacar sobre el fondo oscuro. Regla:
  sobre fondo oscuro, naranja claro (`orange-400`/`orange-600`), no
  `--color-accent`. También `generateStaticParams` de producto y marca
  captura errores de base durante el build para que una caída de Neon no
  rompa el deploy.

- **Auditoría de performance (nov. 2026, rama `perf/optimizacion`):**
  - *Hallazgo:* `/productos/[slug]` y `/marcas/[slug]` eran dinámicas (ƒ,
    `Cache-Control: no-store`): sin `generateStaticParams` Next 16 no hace
    ISR y el `revalidate` no aplicaba; cada visita ejecutaba 3-5 consultas.
  - *Bloque 1:* `generateStaticParams` en producto y marca (ahora ●, cache
    de 5 min; TTFB local ~550 ms → ~4 ms); `cache()` de React en
    `getProductBySlug`, `getCategoryBySlug`, `getBrandBySlug`,
    `getPublishedTopCategories`, `getPublishedBrands` (antes
    `generateMetadata` y la página repetían la consulta); `formats` AVIF +
    WebP y `minimumCacheTTL` de 30 días en `next/image`; `Cache-Control`
    inmutable en `/brand/*`; borrado `public/brand/tcb-hero.png` (sin uso).
  - *Bloque 2:* panel de cotización (`quote-drawer-lazy.tsx`) y buscador
    del header se descargan al primer uso (`next/dynamic`, `ssr: false`);
    se quitó `loading.tsx` de la ficha de producto, que hacía que un slug
    inexistente respondiera 200 (soft 404): ahora responde 404 real.
  - *Bloque 3:* navegación (categorías y marcas) cacheada entre requests
    con `unstable_cache` (5 min, tag `catalog-nav`); las acciones del admin
    de productos, categorías y marcas la invalidan con `updateTag`. La
    consulta de "misma categoría" de la ficha corre en paralelo con las
    relaciones.
  - *Pendiente:* `/insumos` sigue en ~0,7 s (varias consultas en cadena,
    dinámica por `searchParams`); medir Lighthouse/Core Web Vitals sobre el
    sitio desplegado; redimensionar las fotos al subirlas (hay originales de
    hasta 490 KB); confirmar que Vercel y Neon estén en la misma región.

- **Logo corporativo (nov. 2026):** nuevo logo provisto por el cliente,
  rehecho en SVG con texto a curvas y fondo transparente en
  `public/brand/` (`logo-header`, `logo-sub`, `logo-full`, `icon`, cada uno
  con versión `-light` para fondos oscuros). Header y footer usan
  `logo-header(-light).svg`; el favicon es `app/icon.svg` + `app/icon.png` +
  `app/favicon.ico`; `Organization` JSON-LD usa `logo-512.png`. Se reemplazó
  el monograma anterior (`logo-mark.tsx`). La tipografía es Lexend (la del
  sitio), aproximada a la del original. Quedan sin usar `logo-sub` y
  `logo-full` (previstos para Empresa y la imagen para redes).

- **Marcas (nov. 2026):** DigitalPersona y Fargo se unificaron en una sola
  marca, **HID Global** (`/marcas/hid-global`), porque ambas usaban el logo
  de HID y aparecían duplicadas en la Home; los slugs viejos redirigen
  (`next.config.ts`). Logo de Unitech reemplazado por el oficial (SVG de
  ute.com) y logo de Bluebird recortado (tenía mucho margen transparente).
  Siguen sin logo: **Uniform**. Los logos de marca se cargan en Vercel Blob
  y se guardan en `brands.logo_url`; si se cambian directo en la base, la
  Home tarda hasta 1 h en mostrarlos (revalidate); guardar la marca desde
  el panel refresca la Home al instante.

**Pendiente — P0:**
- ~~Reemplazar el copy placeholder de Home y Empresa~~ — **hecho
  parcialmente**: el usuario confirmó que la empresa opera desde 1992, así
  que el párrafo institucional (Home teaser, Empresa y la tarjeta
  "Trayectoria comprobada") ya menciona ese dato real en vez del genérico
  anterior. Sigue sin certificaciones ni diferenciales adicionales
  verificables — el usuario confirmó que por ahora no hay más para agregar.
- NAP: dirección y razón social ya cargadas (ver "Datos de la empresa").
  Faltan teléfono y horario para poder agregar `LocalBusiness` y dar de
  alta Google Business Profile.
- Seguir completando el catálogo. **Estado actual (nov. 2026): 151
  productos en la base, 63 publicados y 88 en borrador.** Las 157 filas de
  `tcb-280826.xlsx` ya están cargadas (excluidas: estanterías, notebooks,
  monitor, teclado y la línea de servicio "impresión de etiquetas"). Quedan
  en borrador, a la espera de revisión y fotos: 53 rollos de etiquetas, 23
  ribbons, 5 accesorios/repuestos sin foto oficial, 3 etiquetas RFID y 4
  equipos sueltos (por ejemplo Zebra TC21, que falta investigar). Los
  publicados con foto y ficha técnica verificadas contra fuente oficial son
  los equipos (impresoras, lectores, colectores, RFID); de los 13 accesorios
  publicados, 4 tienen foto (extraída de la guía oficial de Zebra) y 9 siguen
  sin foto. 24
  relaciones accesorio/compatible cargadas. Pendiente: decidir si se
  publican los insumos en borrador (el selector de `/insumos` gana valor al
  hacerlo), una etiqueta sintética apta para transferencia térmica, y
  datos de Identificación/Biometría e Impresoras RFID (poco contenido).
  Registro de decisiones y dudas de la carga: `docs/LOG-2026-08-28-carga-nocturna.md`.

**Pendiente — P1:**
- Cargar el stock de los artículos (todos vacíos: el sitio muestra "Consultar
  stock"). El usuario lo carga desde el panel o entrega un Excel actualizado
  con SKU y cantidad; no usar las cantidades de `tcb-280826.xlsx`.
- Probar en el panel publicado las pantallas de Categorías padre (marcar,
  principal, alta rápida, borrar) y el campo Stock: no se probaron con sesión.
- ~~`Offer` en el JSON-LD de producto~~ — hecho (precios públicos en USD + IVA).
  Pendiente: revisar precio del cabezal ZT420 (USD 1.270,50, parece alto) y
  corregir el IVA de los SKU 4004, 4030, 4091 y 4099 (el Excel no coincide
  con 10,5 % ni 21 %).
- Las 5 páginas de `/soluciones/[slug]` (`lib/content/industry-solutions.ts`)
  hoy son muy flacas (título + una línea + 2 botones). Decisión del usuario:
  no es prioridad ahora, pero cuando se retome **no** desarrollarlas como
  "soluciones" genéricas — el sitio vende hardware, no servicios de
  consultoría. Reencuadrarlas como casos de éxito/uso concretos (ej. "así
  resolvimos trazabilidad de depósito con RFID", con el hardware real
  involucrado), no como propuesta de solución abstracta.
- Ampliar `/servicio-tecnico`: hoy solo afirma lo confirmado (servicio
  técnico propio). Falta el dato real de qué marcas y equipos atiende, qué
  reparaciones hace y en qué plazos, para poder publicarlo sin inventar.

**P2/P3:** guías técnicas (TechArticle/HowTo), página de aterrizaje por
datasheet (hoy los PDF cuelgan sueltos, link directo al blob — el hub de
`/recursos` es un paso intermedio, no reemplaza esto), buscador de
compatibilidad insumo↔impresora, comparador de specs.

**Ideas de diseño (referencia: barcodesinc.com, competidor de referencia en
hardware AIDC B2B)** — para aplicar cuando se rediseñe Home/catálogo:
- Grilla de categorías con ícono — **ya implementado** (ver arriba).
- Sellos de garantía/confianza arriba del fold — **ya lo tenemos** vía la
  sección de Diferencial B2B en Home, solo falta contenido 100% confirmado
  (hoy es genérico, no cifras/certificaciones reales).
- "Buscador de compatibilidad" (insumo↔impresora) como herramienta destacada,
  no solo un filtro más — coincide con el P3 de arriba.
- Centro de recursos en el footer — **ya lo tenemos** vía `/recursos`
  (queda como P2 sumar generador de códigos y guías de selección).
- Teléfono/WhatsApp de ventas visible en el header, no solo en Contacto —
  hoy el WhatsApp flotante ya cumple ese rol, evaluar si conviene además en
  el header para desktop.

### Fase 2 — E-commerce — ⏸️ No iniciar sin aprobación explícita
Roadmap conceptual (clientes, variantes, precios, stock, carrito, checkout,
pagos, pedidos, envíos, promociones). El modelo de datos actual ya está
preparado para esto; no crear tablas ni pantallas de esta fase todavía.

El diagnóstico y la propuesta de arquitectura (Mercado Pago Checkout Pro,
modelo híbrido venta online / cotización, facturación A/B, moneda USD→ARS)
están en [PLAN-ECOMMERCE.md](PLAN-ECOMMERCE.md). Es solo diseño: faltan las
respuestas del negocio (IVA, stock, facturación, categorías a vender online)
antes de empezar.

## Cómo seguir si una sesión se corta

1. Leer este archivo — dice qué fase está en curso y qué está hecho/pendiente
   dentro de esa fase.
2. Correr `git log --oneline -15` para confirmar el último commit real
   (este documento puede quedar un paso adelante o atrás del último commit).
3. Retomar por el primer ítem pendiente listado arriba, no replantear la
   arquitectura salvo que el usuario lo pida explícitamente.
