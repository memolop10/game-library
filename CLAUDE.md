# game-library

Biblioteca web de videojuegos. El usuario busca juegos por nombre, género, año de
lanzamiento o si ganaron el GOTY; los resultados se muestran en cards y al
seleccionar uno se abre su vista de detalle con sinopsis, calificaciones, portada
y el premio.

Los datos vienen de la **API de RAWG**, menos los ganadores del GOTY, que son
dato propio (ver más abajo).

## Vistas

1. **Catálogo, en `/`**: es la página de entrada, sin landing ni dashboard
   intermedio. El buscador va arriba a lo ancho y los filtros (género (uno o
   varios), año y "solo GOTY") en una columna a la izquierda; todo se ve desde el
   primer render. Sin filtros se listan los juegos más
   populares, porque el buscador filtra cards y tiene que haber cards que
   filtrar; el estado vacío es solo para "sin resultados". Cards con portada,
   nombre, año, nota, géneros y badge de GOTY con su año.
2. **Detalle** (`/juegos/[slug]`): portada, sinopsis, calificaciones, GOTY + año,
   géneros, plataformas y fecha de lanzamiento.

## Stack

Next.js 16.5 (App Router, `src/app/`), React 19, TypeScript, Tailwind 4 (vía
loader de Turbopack), axios, zod 4, motion y `server-only`. La UI se escribe a
mano con Tailwind: no hay librería de componentes (ver más abajo).

`next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true`.

**Next 16 rompe con versiones anteriores.** La fuente de verdad es la
documentación local en `node_modules/next/dist/docs/`; para consultarla existe el
subagente `next-docs`. No escribir código de Next de memoria.

## Decisiones tomadas y por qué

### El GOTY es dato nuestro

RAWG **no tiene** ningún campo de premios: el detalle de un juego no lo expone, y
los tags `goty` (13 juegos) y `game-of-the-year` (4 juegos) son etiquetas puestas
por usuarios, inservibles — Elden Ring, el GOTY 2022 real, no lleva ninguno de los
dos. Verificado contra la API, no asumido.

Por eso los ganadores viven en `src/data/goty.ts` como entradas
`{ year, slug, award }` indexadas por **slug de RAWG**. Alcance acordado: The Game
Awards 2014–2025 y su predecesor Spike VGA 2003–2013. Un juego puede tener varias
entradas, así que añadir BAFTA, DICE o Golden Joystick no cambia la forma del dato.

Cada slug debe validarse contra RAWG uno por uno antes de darlo por bueno: un slug
escrito de memoria que no existe deja esa entrada sin juego, en silencio. Al crear el
archivo, 4 de 23 slugs apuntaban a otro juego o daban 404.

El archivo exporta `gotyWinners`, `gotySlugs` (base del filtro "solo GOTY"),
`getGotyAwards(slug)` y `isGoty(slug)`. Cubre 2003–2025 completo, sin huecos ni años
duplicados.

### "Solo GOTY" no es un filtro de RAWG

Consecuencia de lo anterior: ese filtro se resuelve al revés que los demás. Se
toman los slugs curados (unas decenas en total), se piden a RAWG y se pagina en
memoria. Los otros filtros (`search`, `genres`, `dates`, `ordering`) los pagina
RAWG. No intentar pedirle a RAWG "la página 2 de los GOTY".

### Las calificaciones son dos fuentes, no muchas

RAWG solo da Metacritic y su propia comunidad. No hay OpenCritic, IGN ni prensa
individual. La vista de detalle muestra:

- `metacritic` (nota global) y `metacritic_platforms[]` (metascore por plataforma
  con link a Metacritic).
- `rating` / `rating_top` / `ratings[]`: nota de la comunidad RAWG con su
  distribución (`exceptional`, `recommended`, `meh`, `skip`).

`esrb_rating` es clasificación por edad, **no** una nota: no mezclarlo con las
calificaciones.

### Sin estado global ni cliente de datos en el cliente

Se quitaron **zustand** y **TanStack Query** (con sus devtools) el 2026-10-29, antes
de escribir código que dependiera de ellos. Con `cacheComponents: true` el catálogo
se renderiza en el servidor y los filtros viven en los `searchParams` de la URL: así
el filtro es compartible por link, sobrevive al refresh y no necesita un store.
Cambiar un filtro es una navegación de servidor, que `partialPrefetching` hace
rápida.

Si más adelante hacen falta scroll infinito o cambios de filtro sin navegación, se
vuelve a evaluar TanStack Query entonces — no antes.

### Sin antd: la UI es Tailwind a mano

antd se desinstaló el 2026-11-10 (con `@ant-design/nextjs-registry`), porque **es
incompatible con `cacheComponents: true`**. No era un error nuestro ni se
arreglaba subiendo versiones:

```
Error: Route "/": Next.js encountered the unstable value `Math.random()`
in a Client Component.    at RootLayout (src/app/layout.tsx)
```

`AntdRegistry` llama a `createCache()` de `@ant-design/cssinjs`, cuyo
`StyleContext.js:13` construye su `cssinjsInstanceId` con `Math.random()`; el
prerender de Cache Components rechaza valores inestables en un Client Component.
`@ant-design/nextjs-registry` 1.3.0 y `@ant-design/cssinjs` 2.1.2 eran las últimas
publicadas, y antd 6.6.5 depende de cssinjs de lleno.

Las alternativas eran envolver el registry en `<Suspense>` (el árbol entero pasa a
streaming y se pierde el shell estático) o apagar `cacheComponents` (adiós Partial
Prerender). Se eligió quitar antd: la UI de esta app son cards, un badge, un input,
dos selects y paginación, que no justifican una librería de componentes. De paso
desapareció el choque entre el preflight de Tailwind 4 y el reset de antd, y unos
40 paquetes `rc-component`.

**No reinstalar antd** —ni otra librería basada en CSS-in-JS con estado de módulo—
sin reabrir esta decisión. `motion` sigue instalado para animaciones.

### Rutas por slug

Las URLs propias usan el slug de RAWG (`/juegos/elden-ring`), no el id numérico.
RAWG acepta ambos en `/games/{idOrSlug}`.

### Los schemas descartan, no conservan

Los schemas de `src/types/rawg.ts` se dejan en el modo por defecto de zod 4
(`strip`) y **no** usan `.loose()`. Las dos cosas toleran campos no modelados sin
fallar, que es lo que hace falta con una API que manda ~31 campos por juego, pero
`loose` los conserva y `strip` los tira. Como la idea era justamente no arrastrar
los ~12KB de SEO y tags, `strip` es el que cumple: verificado, de los ~31 campos
de un juego de lista sobreviven 14.

De paso, las URLs `next`/`previous` se reducen a un booleano dentro del propio
schema, así que la key no sobrevive a la validación ni por accidente.

### La búsqueda va con `search_precise`

La búsqueda ancha de RAWG mete demasiado ruido: `search=elden` devuelve 495
resultados, con `eden*`, `Elder Sign` y `The Maker's Eden` dentro. Con
`search_precise=true` son 24, los mismos primeros puestos y sin la paja.
Comprobado también que no rompe las búsquedas de varias palabras ("zelda breath"
sigue dando Breath of the Wild primero), que era el riesgo.

Lo que **no** se hace es forzar `ordering` cuando hay búsqueda: RAWG ya devuelve
por relevancia y pedirle `-added` encima entierra la coincidencia buena.

### `getGame` devuelve `null`, no lanza

Un error lanzado dentro de un scope `use cache` **cruza una frontera de
serialización**: llega al llamador reconstruido, sin la clase ni las propiedades
extra, así que un `error instanceof RawgError` de fuera falla siempre. La doc de
Next lo dice y recomienda devolver un valor para los fallos esperados.

Por eso el 404 de un juego que no existe se captura dentro de `getGame` (donde el
`instanceof` sí funciona, porque no ha cruzado nada) y sale como `null`. El paso 5
llama a `notFound()` al verlo. El `RawgError` se sigue lanzando para lo demás
(401, schema roto, red), donde basta con que el mensaje llegue al log.

### Un reintento, y solo para lo transitorio

`rawgGet` reintenta una vez. No es precaución teórica: con el timeout en 10s y
RAWG respondiendo a `/games` en ~1.8s, un pico puntual dio un `ECONNABORTED` que
mandó el catálogo entero al `error.tsx`. Son GET sin efectos, así que repetirlos
es seguro.

Solo se reintenta lo que puede cambiar al repetirse: timeout, DNS o 5xx. Un 404 o
un 401 darían lo mismo las veces que se pidan, y reintentarlos solo hace esperar.

### Los filtros necesitan un `<Suspense>`, y el año necesita `use cache`

Dos límites de Cache Components que condicionan la columna de filtros, los dos
verificados contra la doc local antes de escribir el código:

- `useSearchParams` **corta el prerender de la ruta entera** si el componente que
  lo llama no está dentro de un `<Suspense>` ("URL data in a Client Component
  outside of Suspense"). Los controles leen la URL, así que `<FiltersSidebar>`
  los envuelve en un boundary con un fallback de la misma forma. El fallback es
  parte del shell, así que tiene que ser determinista.
- Un Client Component que llame a `new Date()` durante el render rompe igual, con
  el error de valor inestable — el mismo tipo de fallo que nos hizo quitar antd.
  Por eso la lista de años del filtro sale de `getYearOptions()`
  (`src/lib/catalog/years.ts`), un `use cache` con `cacheLife("max")` que se lee en
  el servidor y baja como prop. Es el patrón que da la propia doc de Next.

### Qué se cachea y por cuánto

`cacheLife` va explícito en cada scope, nunca heredado:

| Función | Perfil | Por qué |
| --- | --- | --- |
| `getGames` | `hours` | El catálogo entero sale de aquí; `-added` se mueve a lo largo del día, no por minuto. |
| `getGame` | `days` | La ficha de un juego publicado ya casi no cambia. |
| `getGenres`, `getPlatforms` | `max` | 19 géneros y 51 plataformas; cambian cuando sale una consola. |
| `getGotyGames` | `max` | Son 23 peticiones de golpe y los ganadores cambian una vez al año. |
| `getYearOptions` | `max` | Solo cambia cuando cambia el año. |

`queryCatalog` **no** es un scope cacheado a propósito: lo cacheado está un nivel
más abajo, y lo que queda arriba es filtrar y cortar listas en memoria. Así cada
caché tiene una sola vida y se lee donde está escrita.

### El buscador escribe en la URL, pero no lee de ella mientras escribes

La URL es la fuente de verdad **de los resultados**, no del texto que estás
tecleando. Es una separación deliberada y costó un bug encontrarla: cuando el
input se sincronizaba con la URL sin condiciones, escribías `eld`, a los 300ms
salía la navegación, seguías hasta `elden`, y al aterrizar la respuesta de `eld`
el input **retrocedía** a `eld` con el cursor al final. Cada carga de resultados
peleaba con lo que estabas escribiendo.

La regla que lo arregla: **mientras el input tiene el foco, manda el input**. La
URL solo entra cuando el cambio viene de fuera (atrás/adelante, o los links de
"limpiar" del estado vacío), que es justo cuando el foco no está ahí. Se lleva
con un `useState` de foco y un ajuste durante el render, sin `useEffect`.

Dos detalles del mismo arreglo:
- Al publicar, los demás filtros se releen de `window.location` en ese momento,
  no del render que programó el temporizador: si marcas un género entre tecla y
  tecla, publicar con los filtros capturados lo desharía.
- Verificado en navegador real (Chrome, tecleando a dos tandas y dejando que la
  navegación aterrice en medio): cero retrocesos de texto, las navegaciones se
  publican y el input acaba al día con la URL.

### Lo lento de teclear es `next dev`, no el buscador

Medido en navegador real, desde la última tecla hasta ver los resultados:

| | retraso |
| --- | --- |
| `next start`, término ya pedido antes | **346 ms** (300 son el debounce) |
| `next start`, término nuevo | **1,7 s** (lo que tarda RAWG) |
| `next dev` | **~4 s** |

O sea: en producción el buscador responde en cuanto la caché está caliente, y lo
que se nota en desarrollo es desarrollo. Antes de optimizar nada aquí, medir en
`next start`.

Un aviso que puede hacer perder una tarde: **con DevTools abierto, Chrome manda
`cache-control: no-cache` en cada petición**, y eso desactiva las cachés del
servidor en dev — medido, la misma URL pasa de 0,15 s a entre 1 y 4,8 s, y cada
navegación se vuelve bloqueante. Next lo avisa en la consola con
"rendering with server caches disabled" (`messages/cache-bypass-in-dev.md`). Si
el dev se siente pesado, mirar eso antes que el código.

### El 404 del detalle devuelve 200, y es correcto

`getGame` devuelve `null` cuando RAWG no conoce el slug, y `<GameDetail>` lo
traduce a `notFound()`. El usuario ve el 404 propio de la ruta
(`juegos/[slug]/not-found.tsx`) y Next inyecta `<meta name="robots" content="noindex">`,
pero **el código HTTP es 200**, no 404.

No es un fallo nuestro: la doc de Next lo dice tal cual — "Before streaming
starts, Next.js returns a 404 status code. After streaming starts, the status
code remains 200 and the not-found UI renders in the response". Como la ficha
vive dentro de un `<Suspense>`, el shell ya salió cuando descubrimos que el juego
no existe.

La única forma de recuperar el 404 de verdad sería awaitar `params` en la página,
que es precisamente lo que no se hace aquí (perdería el Partial Prerender de la
ruta entera). El `noindex` cubre lo que de verdad importaba, que era el SEO.

### La sinopsis se recorta sin JavaScript

Las sinopsis de RAWG son largas (la de Elden Ring pasa de 1.500 caracteres), así
que se ven dos párrafos y el resto va en un `<details>`. Es HTML del navegador:
funciona sin JS y `<Synopsis>` sigue siendo Server Component, sin arrastrar un
`"use client"` al árbol que se prerenderiza.

Se usa `description_raw` (texto plano partido por `

`) y no `description`
(HTML), que habría que sanear antes de inyectarlo a cambio de nada.

### Las fichas de los GOTY se prerenderizan

`generateStaticParams` devuelve los 23 `gotySlugs`, así que esas fichas —las más
visitadas— salen del build ya hechas. El resto de juegos se genera a demanda.

Con Cache Components, `generateStaticParams` **no puede devolver un array vacío**:
es la comprobación con la que Next valida que la ruta no lee `cookies()`,
`headers()` ni `searchParams` en tiempo de petición. Y `dynamicParams` no existe
con Cache Components, así que no hay nada que configurar para los demás slugs.

### Nada de fechas con `Date`

`formatReleaseDate` ("25 de febrero de 2022") parte la cadena y usa una tabla de
meses en español, sin construir un `Date` ni llamar a `toLocaleDateString`. Dos
motivos: `new Date("2022-02-25")` se interpreta como UTC y al oeste de Greenwich
devuelve el día 24 —la misma trampa que ya tenía documentada `formatReleaseYear`—
y el ICU de Node no siempre coincide con el del navegador. Así el resultado es
idéntico en los dos lados y no depende del entorno.

### El aviso de LCP del catálogo es informativo: medido, no hay que tocarlo

En `next dev` Next avisa de que la portada de la primera card es el LCP y está en
`loading="lazy"`. Parece que falte marcarla como prioritaria. **Se midió sobre
`next start` y no hace falta:**

| Carga del catálogo | LCP |
| --- | --- |
| primera (el optimizador genera las 16 imágenes por primera vez) | 5,6 s |
| segunda | 0,38 s |
| tercera | 0,37 s |

O sea que los 5,6 s no eran el `lazy`, era `next/image` redimensionando por
primera vez; una vez optimizadas, el LCP se queda en ~0,37 s (el umbral de
"bueno" son 2,5 s) con el HTML listo en 46 ms.

Además, marcar "la primera" sería dudoso aquí: en la rejilla las 16 cards que
entran en pantalla tienen **exactamente el mismo tamaño**, así que cuál es el LCP
depende del viewport, y la doc de `next/image` desaconseja justo ese caso. Donde
sí hay un LCP claro y único es la portada del detalle, y ahí va marcada.

Si algún día se mide mal en un servidor real (con latencia, que localhost no
tiene), lo que toca es `loading="eager"` más `fetchPriority="high"`, **nunca
`priority`**, que está deprecado desde Next 16.

### Los filtros son un sidebar, no una barra

El 2026-12-10 los filtros pasaron de una barra horizontal a una columna a la
izquierda. El motivo concreto: **los 19 géneros estaban escondidos** detrás de un
`<details>` flotante que además tapaba las cards. En el sidebar están los 19 a la
vista y marcar varios es marcar varios, sin abrir nada.

Qué cambió y qué no:

- **No cambió nada por dentro.** Los filtros ya eran enlaces que escriben en la
  URL, así que fue recolocar presentación: `search-params.ts`, `query.ts` y
  `queryCatalog` no se tocaron. Se comprobó con los mismos casos de antes
  (`?genres=action,indie`, `?goty=1&year=2022`, `?year=abc&page=-7`…) y dan lo
  mismo.
- **El buscador se queda arriba, a lo ancho, y sin tocar.** Buscar por nombre no
  es filtrar por categoría, y su comportamiento (el texto que no se pisa) acababa
  de arreglarse. Sí cambió de sitio en el árbol, así que la regresión se volvió a
  verificar en navegador: cero texto perdido.
- La página pasó de 1280 a **1600 px** de ancho para que quepan el sidebar y las
  cuatro columnas de cards; de hecho las cards ganaron sitio (307 px frente a
  300). El `<SiteHeader>` sigue el mismo ancho o el logo queda desalineado.
- La rejilla es `1 / 2 / 3 (lg) / 4 (xl)`. **`game-grid.tsx` y
  `results-skeleton.tsx` tienen que cambiar siempre a la vez** o el esqueleto deja
  de cuadrar y salta el layout al llegar los datos.

**El panel de móvil.** El sidebar se envuelve en un `<details>` y lo que se vuelve
`fixed` es el propio `<details>`, no su contenido: así el `<summary>` queda dentro
del panel y hace de cabecera para cerrarlo. Sin JavaScript y sin estado, como el
"leer más" de la sinopsis. Limitación conocida: **Escape no cierra un `<details>`**;
se cierra con su botón, que sí es accesible por teclado.

El bloque de filtros se renderiza **dos veces** (una para el panel móvil, otra
para la columna de escritorio) en vez de compartir una instancia con un truco de
CSS. Ocultar el contenido de un `<details>` cerrado lo hace el navegador por
dentro y sobrescribirlo depende de detalles de implementación que han ido
cambiando; duplicar unos enlaces sale más barato que una UI rota en un navegador
concreto. El código no se duplica, solo los nodos: es el mismo componente.

## Reglas que no se rompen

- **La `RAWG_API_KEY` nunca llega al cliente.** Todo archivo de `src/lib/rawg/`
  empieza con `import "server-only";` y usa `process.env.RAWG_API_KEY`. Jamás una
  variable `NEXT_PUBLIC_`.
- **Las URLs `next`/`previous` que devuelve RAWG incluyen la key.** No se
  devuelven ni se guardan: `Paginated<T>` expone
  `{ count, page, pageSize, hasNext, results }`.
- Nunca imprimir ni escribir la key en archivos, fixtures, logs ni respuestas.
- Una sola fuente de verdad por type: se define el schema de zod y el type se
  deriva con `z.infer`.
- Las imágenes vienen de `media.rawg.io`; con `next/image` hace falta
  `images.remotePatterns` en `next.config.ts`.

## Capa de datos

El mapa de archivos, los nombres de los schemas y las funciones de acceso, y lo
que ya sabemos de la API de RAWG (endpoints, filtros que funcionan, campos que
suelen venir `null`) están en **`.claude/agents/rawg-integration.md`**. Ese
archivo es la referencia; no duplicar su contenido aquí.

Encima de esa capa, y ya fuera de `lib/rawg/`, está la lógica del catálogo:

- `src/lib/catalog/search-params.ts`: la URL es la única fuente de verdad de los
  filtros. Parsea, serializa, construye hrefs y traduce a `GameFilters`. Lo
  importan los dos lados, así que no es `server-only` y no lee el reloj.
- `src/lib/catalog/query.ts`: `queryCatalog(filters)`, con la bifurcación del GOTY.
- `src/lib/catalog/years.ts`: los años del filtro, en un `use cache`.
- `src/lib/catalog/use-catalog-filters.ts`: el hook que leen los controles
  cliente, con el `useMemo` que hace estable el objeto de filtros.

## Plan

1. ~~`CLAUDE.md` y memoria~~
2. ~~Capa de datos RAWG: `src/types/`, `src/lib/rawg/`~~
3. ~~Dataset GOTY: `src/data/goty.ts`~~
4. ~~Vista de catálogo con filtros~~
5. ~~Vista de detalle~~

El scaffold de rutas y componentes está creado: stubs que compilan, cada uno con
un `TODO` que dice de qué se encarga y de qué paso es. Se va modificando en la
marcha. `/` y `/juegos/[slug]` ya salen del build como **Partial Prerender**
(shell estático + contenido en streaming), que es la forma que buscábamos.

El patrón que hay que respetar en las dos páginas: **la página es síncrona y no
awaita `searchParams` ni `params`**; pasa la promesa a un componente hijo
(`CatalogResults`, `GameDetail`) que la resuelve dentro de un `<Suspense>`.
Awaitar en la página bloquea el prerender de la ruta entera — pasó de verdad al
crear el detalle, no es teoría.

### Configuración pendiente

Hecho: `server-only` instalado, `.env.example` creado (y exceptuado en
`.gitignore`, que ignora `.env*`), zustand y TanStack Query desinstalados,
`metadata` real y `lang="es"` en el layout, y el `font-family: Arial` de
`globals.css` cambiado a `var(--font-sans)` para que las Geist se apliquen.

También hecho: `images.remotePatterns` para `media.rawg.io/media/**`, que ya sirve
las portadas por el optimizador de `next/image` (verificado: devuelve JPEG real,
no un 400).

No queda configuración pendiente para el paso 5.

### Versiones: por qué next va fijado y no flotante

`package.json` fija la versión de **next** exacta (y `eslint-config-next` igual) por
seguridad, no por capricho: 16.4.0 — la versión con la que nació el proyecto —
tenía dos RCE sin autenticar que daban justo donde esta app vive, la API de
optimización de imágenes con SVG y las funciones `use cache` que devuelven typed
arrays. Se subió el 2026-10-29 a 16.4.3 y hoy va en **16.5.1**. **No bajar de
16.4.3.**

Por lo mismo `zod` va en `^4.6.7`: por debajo de 4.6.6 se podía agotar la memoria
validando colecciones grandes, y toda la validación de RAWG pasa por zod.

El 2026-11-10, al cambiar el árbol de dependencias, aparecieron dos avisos nuevos
de `npm audit`: `follow-redirects` (high, vía axios) se arregló con `npm audit fix`
(1.16.3), y quedan 8 moderate de `minimatch` dentro de `@typescript-eslint`, que
entra por `eslint-config-next`. El único "arreglo" que ofrece npm es bajar
`eslint-config-next` a 15.5.29, lo que rompería el lint de Next 16: **no se hace**.
Son dependencias de desarrollo que solo corren en el lint — `npm audit --omit=dev`
da 0. Conviene revisarlo cada tanto: los avisos aparecen cuando se publican, no
solo cuando cambian las dependencias.

## Notas

- `AGENTS.md` lo genera y reescribe `next dev`. No editarlo a mano.
- `next build` avisa de un `package-lock.json` suelto en el directorio home, fuera
  del repo, y lo ignora. Es informativo y correcto; no hace falta tocar nada.
