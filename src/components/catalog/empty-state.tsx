import Link from "next/link";
import { catalogHref } from "@/lib/catalog/search-params";
import type { CatalogFilters } from "@/lib/catalog/search-params";

/**
 * Solo para "tu búsqueda no devolvió nada". **No** es la pantalla de entrada: al
 * entrar sin filtros el catálogo muestra los juegos más populares, y si esto
 * apareciera ahí sería un error nuestro, no una lista vacía de verdad.
 *
 * Dice qué filtros están puestos y ofrece quitarlos, porque la causa habitual de
 * una lista vacía es una combinación demasiado estrecha (un año concreto + "solo
 * GOTY", por ejemplo, que fuera de 2003–2025 no devuelve nada por definición).
 */
export function EmptyState({ filters }: { filters: CatalogFilters }) {
  const activos = describirFiltros(filters);

  return (
    <div className="py-16 text-center">
      <p className="text-foreground/70">Ningún juego coincide con esos filtros.</p>

      {activos.length > 0 && (
        <p className="mt-2 text-sm text-foreground/50">
          Filtrando por {activos.join(" · ")}.
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        {filters.goty && (
          <Link
            href={catalogHref(filters, { goty: false })}
            className="rounded-lg border border-foreground/15 px-3 py-2 hover:border-foreground/40"
          >
            Quitar &quot;solo GOTY&quot;
          </Link>
        )}
        {filters.year !== null && (
          <Link
            href={catalogHref(filters, { year: null })}
            className="rounded-lg border border-foreground/15 px-3 py-2 hover:border-foreground/40"
          >
            Quitar el año {filters.year}
          </Link>
        )}
        {filters.genres.length > 0 && (
          <Link
            href={catalogHref(filters, { genres: [] })}
            className="rounded-lg border border-foreground/15 px-3 py-2 hover:border-foreground/40"
          >
            Quitar los géneros
          </Link>
        )}
        <Link
          href="/"
          className="rounded-lg border border-foreground/30 px-3 py-2 hover:border-foreground/60"
        >
          Limpiar todo
        </Link>
      </div>
    </div>
  );
}

function describirFiltros(filters: CatalogFilters): string[] {
  const partes: string[] = [];
  if (filters.q) partes.push(`"${filters.q}"`);
  if (filters.genres.length > 0) partes.push(filters.genres.join(", "));
  if (filters.year !== null) partes.push(String(filters.year));
  if (filters.goty) partes.push("solo GOTY");
  return partes;
}
