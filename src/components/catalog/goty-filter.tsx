"use client";

import Link from "next/link";
import { catalogHref } from "@/lib/catalog/search-params";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";

/**
 * Toggle de `?goty=1`, con la pinta de un interruptor para que se vea si está
 * puesto sin tener que leerlo.
 *
 * Este filtro no se le pide a RAWG, que no tiene ningún campo de premios: lo
 * resuelve `lib/catalog/query.ts` con los slugs de `data/goty.ts`. Desde aquí no
 * se nota: es un parámetro más de la URL.
 */
export function GotyFilter() {
  const filters = useCatalogFilters();

  return (
    <section>
      <h2 className="text-sm font-semibold">Premios</h2>
      <Link
        href={catalogHref(filters, { goty: !filters.goty })}
        scroll={false}
        aria-pressed={filters.goty}
        className={`mt-2 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
          filters.goty
            ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
            : "border-foreground/15 text-foreground/70 hover:border-foreground/30 hover:text-foreground"
        }`}
      >
        <span>
          <span aria-hidden="true">🏆 </span>
          Solo GOTY
        </span>
        <span
          aria-hidden="true"
          className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
            filters.goty ? "bg-amber-400" : "bg-foreground/20"
          }`}
        >
          <span
            className={`size-4 rounded-full bg-background transition-transform ${
              filters.goty ? "translate-x-4" : ""
            }`}
          />
        </span>
      </Link>
    </section>
  );
}
