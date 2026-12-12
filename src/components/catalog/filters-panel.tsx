"use client";

import Link from "next/link";
import { GenreFilter } from "./genre-filter";
import { YearFilter } from "./year-filter";
import { GotyFilter } from "./goty-filter";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";
import type { CatalogFilters } from "@/lib/catalog/search-params";
import type { Genre } from "@/types/game";

/**
 * Los filtros en sí, y el envoltorio que los enseña de dos maneras:
 *
 * - En escritorio son una columna siempre visible.
 * - En móvil van dentro de un `<details>` que se abre a pantalla completa. El
 *   truco está en que lo que se vuelve `fixed` es el propio `<details>`, así que
 *   su `<summary>` queda dentro del panel y hace de cabecera para cerrarlo. Es
 *   HTML del navegador: sin JavaScript y sin estado, como el "leer más" de la
 *   sinopsis y como era el antiguo desplegable de géneros.
 *
 * El bloque se renderiza **dos veces**, una por cada presentación, en vez de
 * compartir una sola instancia con un truco de CSS. El motivo es que ocultar el
 * contenido de un `<details>` cerrado lo hace el navegador por dentro y
 * sobrescribirlo depende de detalles de implementación que han ido cambiando;
 * duplicar unos cuantos enlaces es más barato que una UI que se rompa en un
 * navegador concreto. El código no se duplica: es el mismo `<Filtros>`.
 *
 * Limitación conocida: la tecla Escape no cierra un `<details>`. Se cierra con el
 * propio botón, que es accesible por teclado.
 */
export function FiltersPanel({
  genres,
  years,
}: {
  genres: readonly Genre[];
  years: readonly number[];
}) {
  const filters = useCatalogFilters();
  const activos = contarActivos(filters);

  return (
    <>
      <details className="lg:hidden open:fixed open:inset-0 open:z-40 open:overflow-y-auto open:bg-background open:p-4">
        <summary className="sticky top-0 flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-foreground/15 bg-background px-3 py-2 text-sm font-medium select-none">
          <span className="group-open:hidden">
            Filtros
            {activos > 0 && (
              <span className="ml-1 rounded-full bg-foreground/10 px-1.5 py-0.5 text-xs">
                {activos}
              </span>
            )}
          </span>
          <span aria-hidden="true" className="text-foreground/40">
            ▾
          </span>
        </summary>

        <div className="mt-4 pb-4">
          <Filtros genres={genres} years={years} filters={filters} activos={activos} />
        </div>
      </details>

      <div className="hidden lg:block">
        <Filtros genres={genres} years={years} filters={filters} activos={activos} />
      </div>
    </>
  );
}

function Filtros({
  genres,
  years,
  filters,
  activos,
}: {
  genres: readonly Genre[];
  years: readonly number[];
  filters: CatalogFilters;
  activos: number;
}) {
  return (
    <div className="space-y-6">
      {activos > 0 && (
        <div className="flex items-center justify-between gap-2 border-b border-foreground/10 pb-3">
          <p className="text-xs text-foreground/50">
            {activos === 1 ? "1 filtro activo" : `${activos} filtros activos`}
          </p>
          <Link
            href={catalogHrefLimpio(filters)}
            scroll={false}
            className="text-xs underline underline-offset-2 hover:text-foreground"
          >
            Limpiar
          </Link>
        </div>
      )}

      <GotyFilter />
      <YearFilter years={years} />
      <GenreFilter genres={genres} />
    </div>
  );
}

/**
 * "Limpiar" quita los filtros de categoría pero **respeta la búsqueda**: el texto
 * del buscador no es un filtro de esta columna, y borrarlo desde aquí sería
 * quitarle al usuario algo que no estaba tocando.
 */
function catalogHrefLimpio(filters: CatalogFilters): string {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  const texto = query.toString();
  return texto ? `/?${texto}` : "/";
}

/** La búsqueda no cuenta: vive arriba, en su propia barra. */
function contarActivos(filters: CatalogFilters): number {
  return (
    filters.genres.length + (filters.year !== null ? 1 : 0) + (filters.goty ? 1 : 0)
  );
}
