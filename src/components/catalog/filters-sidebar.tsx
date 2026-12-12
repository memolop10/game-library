import { Suspense } from "react";
import { FiltersPanel } from "./filters-panel";
import { getGenres } from "@/lib/rawg/catalogs";
import { getYearOptions } from "@/lib/catalog/years";

/**
 * Columna de filtros. Server Component: no awaita `searchParams`, así que no
 * mete la página en render dinámico.
 *
 * Lo que sí awaita son los dos catálogos que llenan los controles, y es
 * deliberado: `getGenres()` y `getYearOptions()` son scopes `use cache`, así que
 * el prerender los resuelve y su salida entra en el shell estático en vez de
 * quedarse como un hueco dinámico.
 *
 * El `<Suspense>` **no es decorativo**: los controles leen la URL con
 * `useSearchParams`, y en Next 16 un Client Component que lee datos de la
 * petición fuera de un boundary corta el prerender de la ruta entera. El
 * fallback tiene la misma forma que la columna real para que no salte el layout.
 */
export async function FiltersSidebar() {
  const [genres, years] = await Promise.all([getGenres(), getYearOptions()]);

  return (
    <aside aria-label="Filtros del catálogo">
      <Suspense fallback={<FiltersSidebarFallback />}>
        <FiltersPanel genres={genres} years={years} />
      </Suspense>
    </aside>
  );
}

/** Determinista a propósito: forma parte del shell estático. */
function FiltersSidebarFallback() {
  return (
    <div aria-hidden="true">
      <div className="h-[38px] animate-pulse rounded-lg bg-foreground/10 lg:hidden" />
      <div className="hidden space-y-6 lg:block">
        <div className="h-[58px] animate-pulse rounded-lg bg-foreground/10" />
        <div className="h-[62px] animate-pulse rounded-lg bg-foreground/10" />
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-foreground/10" />
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="h-7 animate-pulse rounded bg-foreground/10" />
          ))}
        </div>
      </div>
    </div>
  );
}
