"use client";

import { useRouter } from "next/navigation";
import { catalogHref } from "@/lib/catalog/search-params";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";

/**
 * Año de lanzamiento. Es el único filtro del sidebar que no es una lista de
 * clics: son unos 70 años y no caben, así que se queda como desplegable.
 *
 * En RAWG no hay filtro de año: se traduce al rango `dates=YYYY-01-01,YYYY-12-31`,
 * y eso lo hace `toRawgFilters`.
 *
 * Los años llegan por prop desde `<FiltersSidebar>` porque calcularlos aquí
 * (`new Date()`) rompería el prerender: un Client Component no puede leer el
 * reloj durante el render con Cache Components. Ver `lib/catalog/years.ts`.
 */
export function YearFilter({ years }: { years: readonly number[] }) {
  const router = useRouter();
  const filters = useCatalogFilters();

  return (
    <section>
      <h2 className="text-sm font-semibold" id="filtro-anio">
        Año
      </h2>
      <select
        value={filters.year ?? ""}
        aria-labelledby="filtro-anio"
        onChange={(event) => {
          const value = event.target.value;
          router.replace(
            catalogHref(filters, { year: value === "" ? null : Number(value) }),
            { scroll: false },
          );
        }}
        className="mt-2 w-full rounded-lg border border-foreground/15 bg-transparent px-2 py-2 text-sm"
      >
        <option value="">Cualquier año</option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </section>
  );
}
