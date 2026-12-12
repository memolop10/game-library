import Link from "next/link";
import { catalogHref } from "@/lib/catalog/search-params";
import type { CatalogFilters } from "@/lib/catalog/search-params";

/**
 * Paginación con `<Link>`, no con estado: la página vive en `?page=`, así que el
 * link ya es el estado siguiente, es compartible y Next lo puede prefetchar.
 *
 * Server Component: recibe los filtros ya parseados de `<CatalogResults>`, así
 * que no necesita leer la URL y no arrastra un boundary de `<Suspense>`.
 *
 * `hasNext` viene de `Paginated<T>` y no de las URLs `next`/`previous` de RAWG,
 * que llevan la API key y no salen del servidor.
 */
export function Pagination({
  filters,
  page,
  hasNext,
  count,
  pageSize,
}: {
  filters: CatalogFilters;
  page: number;
  hasNext: boolean;
  count: number;
  pageSize: number;
}) {
  const totalPaginas = Math.max(1, Math.ceil(count / pageSize));
  if (totalPaginas <= 1) return null;

  const hasPrev = page > 1;

  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Paginación">
      <PageLink
        href={catalogHref(filters, { page: page - 1 })}
        disabled={!hasPrev}
        label="Anterior"
      />
      <p aria-live="polite" className="px-2 text-sm text-foreground/60">
        Página {page} de {totalPaginas}
      </p>
      <PageLink
        href={catalogHref(filters, { page: page + 1 })}
        disabled={!hasNext}
        label="Siguiente"
      />
    </nav>
  );
}

/**
 * Un link deshabilitado no es un link: en los extremos se pinta un `<span>`, para
 * que el teclado y el lector de pantalla no lo ofrezcan.
 */
function PageLink({
  href,
  disabled,
  label,
}: {
  href: string;
  disabled: boolean;
  label: string;
}) {
  const base = "rounded-lg border px-3 py-2 text-sm";

  if (disabled) {
    return (
      <span className={`${base} border-foreground/10 text-foreground/30`}>{label}</span>
    );
  }

  return (
    <Link
      href={href}
      className={`${base} border-foreground/15 hover:border-foreground/40`}
    >
      {label}
    </Link>
  );
}
