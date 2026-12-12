import { GameGrid } from "./game-grid";
import { Pagination } from "./pagination";
import { EmptyState } from "./empty-state";
import { parseCatalogParams } from "@/lib/catalog/search-params";
import { queryCatalog } from "@/lib/catalog/query";

/**
 * Resultados del catálogo. Es el único sitio que awaita `searchParams`, y por eso
 * vive dentro del `<Suspense>` de la página: si lo awaitara la página, se
 * perdería el shell estático de la ruta entera.
 *
 * Sin filtros se listan los juegos más populares (`ordering=-added`, lo pone
 * `toRawgFilters`). Eso no es un relleno: el buscador filtra cards, así que tiene
 * que haber cards desde el primer render. El estado vacío es solo para "esta
 * consulta no devolvió nada".
 */
export async function CatalogResults({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const filters = parseCatalogParams(await searchParams);
  const { results, count, page, pageSize, hasNext } = await queryCatalog(filters);

  if (results.length === 0) {
    return (
      <section>
        <EmptyState filters={filters} />
      </section>
    );
  }

  return (
    <section>
      <p className="text-sm text-foreground/60" aria-live="polite">
        {resumen(count, filters.goty)}
      </p>
      <GameGrid games={results} />
      <Pagination
        filters={filters}
        page={page}
        hasNext={hasNext}
        count={count}
        pageSize={pageSize}
      />
    </section>
  );
}

/**
 * `count` de la rama normal es el total que dice RAWG (cientos de miles sin
 * filtros), mientras que en la rama GOTY es el número de ganadores que quedan
 * tras filtrar. Se redactan distinto porque significan cosas distintas.
 */
function resumen(count: number, goty: boolean): string {
  if (goty) {
    return count === 1 ? "1 ganador del GOTY" : `${count} ganadores del GOTY`;
  }
  return `${count.toLocaleString("es")} juegos`;
}
