"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { parseCatalogUrl } from "./search-params";
import type { CatalogFilters } from "./search-params";

/**
 * Los filtros tal como están en la URL, para los controles cliente.
 *
 * Existe para que los cuatro controles lean la URL igual y una sola vez por
 * render, y sobre todo para que el objeto sea **estable entre renders**: sin el
 * `useMemo`, cada render devolvería un objeto nuevo y cualquier `useEffect` que
 * dependa de los filtros (el debounce del buscador) se dispararía en bucle.
 *
 * Ojo con dónde se usa: `useSearchParams` lee datos de la petición, así que todo
 * componente que llame a este hook tiene que estar dentro de un `<Suspense>`. Si
 * no, Next 16 corta el prerender de la ruta entera con
 * "URL data in a Client Component outside of Suspense". Ese boundary lo pone
 * `<FiltersBar>`.
 */
export function useCatalogFilters(): CatalogFilters {
  const params = useSearchParams();
  const search = params.toString();
  return useMemo(() => parseCatalogUrl(new URLSearchParams(search)), [search]);
}
