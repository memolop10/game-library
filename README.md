# game-library

Biblioteca web de videojuegos: busca por nombre, filtra por género, año o
ganadores del GOTY, y abre la ficha de cualquier juego con su sinopsis,
calificaciones, portada y premios.

Los datos vienen de la [API de RAWG](https://rawg.io/apidocs). Los ganadores del
GOTY son dato propio del proyecto, porque RAWG no expone premios.

## Vistas

- **Catálogo (`/`)** — buscador arriba a lo ancho y filtros en una columna a la
  izquierda (géneros, año y "solo GOTY"). Sin filtros se listan los juegos más
  populares. Las cards muestran portada, nombre, año, nota, géneros y el badge
  de GOTY con su año.
- **Detalle (`/juegos/[slug]`)** — portada, sinopsis recortable, Metacritic
  (global y por plataforma), nota y distribución de la comunidad de RAWG,
  géneros, plataformas, fecha de lanzamiento y premios.

Las dos rutas salen del build como **Partial Prerender**: shell estático y
contenido en streaming.

## Stack

| | |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Cache Components) |
| UI | React 19, Tailwind CSS 4, `motion` |
| Datos | axios + zod 4 contra la API de RAWG |
| Lenguaje | TypeScript |

No hay librería de componentes, ni estado global, ni cliente de datos en el
navegador: los filtros viven en la URL y el render es de servidor. El por qué de
cada una de esas decisiones está en [`CLAUDE.md`](CLAUDE.md).

## Requisitos

- Node.js 20.9 o superior
- Una API key gratuita de RAWG — se pide en <https://rawg.io/apidocs>

## Puesta en marcha

```bash
git clone https://github.com/memolop10/game-library.git
cd game-library
npm install
cp .env.example .env.local   # y pega tu key en RAWG_API_KEY
npm run dev
```

La app queda en <http://localhost:3000>.

### Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `RAWG_API_KEY` | sí | Key de RAWG. **Solo servidor**: nunca se prefija con `NEXT_PUBLIC_` ni llega al navegador. |
| `RAWG_API_URL` | no | Base de la API. Por defecto `https://api.rawg.io/api`. |

`.env.local` está ignorado por git; `.env.example` es la plantilla.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con Turbopack |
| `npm run build` | Build de producción |
| `npm start` | Sirve el build |
| `npm run lint` | ESLint |

Un aviso útil: **en `next dev` con DevTools abierto, Chrome manda
`cache-control: no-cache` y las cachés de servidor se desactivan**, así que todo
se siente lento sin que el código tenga nada que ver. Para medir rendimiento,
usar `npm run build && npm start`.

## Filtros en la URL

El estado del catálogo es la query string, así que cualquier combinación de
filtros es compartible por link y sobrevive al refresh.

| Parámetro | Ejemplo | Notas |
| --- | --- | --- |
| `q` | `?q=elden` | Búsqueda por nombre (`search_precise` de RAWG) |
| `genres` | `?genres=action,indie` | Uno o varios slugs de género |
| `year` | `?year=2022` | Año de lanzamiento |
| `goty` | `?goty=1` | Solo ganadores del GOTY |
| `page` | `?page=3` | 20 juegos por página |

Los valores se validan con zod y caen al defecto si no tienen sentido, de modo
que una URL escrita a mano (`?year=abc&page=-7`) nunca rompe la vista.

## Estructura

```
src/
├── app/                      # rutas (App Router)
│   ├── page.tsx              # catálogo
│   └── juegos/[slug]/        # detalle
├── components/
│   ├── catalog/              # buscador, sidebar de filtros, grid, paginación
│   ├── game/                 # hero, sinopsis, calificaciones, badge de GOTY
│   └── layout/
├── data/goty.ts              # ganadores 2003–2025, indexados por slug de RAWG
├── lib/
│   ├── rawg/                 # cliente, schemas, mappers y acceso (server-only)
│   └── catalog/              # filtros de URL, consulta y años
└── types/                    # schemas de zod; los types se derivan con z.infer
```

## El dato GOTY

RAWG no tiene campo de premios (sus tags `goty` y `game-of-the-year` son
etiquetas de usuario e incompletas: Elden Ring no lleva ninguna). Por eso
`src/data/goty.ts` guarda a mano los 23 ganadores de **The Game Awards
(2014–2025)** y su predecesor **Spike VGA / VGX (2003–2013)**, como entradas
`{ year, slug, award }` indexadas por slug de RAWG.

Dos consecuencias prácticas:

- Cada slug nuevo hay que **validarlo contra RAWG** antes de darlo por bueno: un
  slug inventado deja la entrada sin juego, en silencio.
- El filtro "solo GOTY" se resuelve al revés que los demás: se piden esos slugs
  a RAWG y se pagina en memoria, porque a RAWG no se le puede pedir "la página 2
  de los GOTY".

Un juego puede tener varias entradas, así que añadir BAFTA, DICE o Golden
Joystick no cambia la forma del dato.

## Documentación del proyecto

- [`CLAUDE.md`](CLAUDE.md) — decisiones tomadas y por qué: qué se cachea y por
  cuánto, por qué se quitaron antd, zustand y TanStack Query, los límites de
  Cache Components que condicionan los filtros, cómo se comporta el buscador y
  qué se midió de rendimiento.
- [`.claude/agents/rawg-integration.md`](.claude/agents/rawg-integration.md) —
  referencia de la capa de datos y lo que sabemos de la API de RAWG: endpoints,
  filtros que funcionan y campos que suelen venir `null`.

`AGENTS.md` lo genera y reescribe `next dev`; no se edita a mano.
