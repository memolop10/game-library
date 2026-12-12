import { Suspense } from "react";
import { SearchField } from "@/components/catalog/search-field";
import { FiltersSidebar } from "@/components/catalog/filters-sidebar";
import { CatalogResults } from "@/components/catalog/catalog-results";
import { ResultsSkeleton } from "@/components/catalog/results-skeleton";

/**
 * Catálogo.
 *
 * Esta página es **síncrona a propósito**: no awaita `searchParams`. Hacerlo aquí
 * metería toda la página en render dinámico y perdería el shell estático que
 * `partialPrefetching` aprovecha. En su lugar pasa la promesa sin resolver a
 * `<CatalogResults>`, que es quien la awaita dentro del `<Suspense>`.
 *
 * El buscador va arriba y a lo ancho, y los filtros en una columna al lado:
 * buscar por nombre no es lo mismo que filtrar por categoría. Cada uno tiene su
 * propio `<Suspense>` porque los dos leen la URL desde el cliente.
 *
 * El contenedor es más ancho que el resto del sitio (1600 en vez de 1280) para
 * que quepan la columna de filtros y las cuatro columnas de cards.
 */
export default function CatalogPage(props: PageProps<"/">) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <Suspense fallback={<SearchFieldFallback />}>
        <SearchField />
      </Suspense>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
        <FiltersSidebar />
        <Suspense fallback={<ResultsSkeleton />}>
          <CatalogResults searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

/** Mismo alto y ancho que el buscador real, para que no salte el layout. */
function SearchFieldFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-[38px] w-full animate-pulse rounded-lg bg-foreground/10 sm:max-w-xs"
    />
  );
}
