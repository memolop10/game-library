"use client";

import Link from "next/link";
import { catalogHref, toggleGenre } from "@/lib/catalog/search-params";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";
import type { Genre } from "@/types/game";

/**
 * Géneros, **todos a la vista**. Antes vivían detrás de un `<details>` flotante
 * que tapaba las cards y obligaba a saber que existían; en el sidebar caben los
 * 19 y se ve de un vistazo cuáles hay y cuáles están puestos.
 *
 * Cada género es un `<Link>`, no un checkbox con `onChange`: el filtro ya vive en
 * la URL, así que el link es literalmente el estado siguiente. De paso funciona
 * sin JS y Next puede prefetcharlo.
 *
 * Marcar varios **amplía** la lista en vez de reducirla: RAWG entiende
 * `genres=action,indie` como un OR. Por eso el texto de ayuda lo dice.
 */
export function GenreFilter({ genres }: { genres: readonly Genre[] }) {
  const filters = useCatalogFilters();
  const seleccionados = filters.genres.length;

  return (
    <section>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Géneros</h2>
        {seleccionados > 0 && (
          <Link
            href={catalogHref(filters, { genres: [] })}
            scroll={false}
            className="text-xs text-foreground/50 underline underline-offset-2 hover:text-foreground"
          >
            Quitar {seleccionados}
          </Link>
        )}
      </div>

      {seleccionados > 1 && (
        <p className="mt-1 text-xs text-foreground/40">
          Se muestran juegos de cualquiera de ellos.
        </p>
      )}

      <ul className="mt-2 space-y-0.5">
        {genres.map((genre) => {
          const activo = filters.genres.includes(genre.slug);
          return (
            <li key={genre.id}>
              <Link
                href={catalogHref(filters, {
                  genres: toggleGenre(filters.genres, genre.slug),
                })}
                scroll={false}
                aria-pressed={activo}
                className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm transition-colors ${
                  activo
                    ? "bg-foreground/10 font-medium"
                    : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                    activo
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground/25"
                  }`}
                >
                  {activo ? "✓" : ""}
                </span>
                <span className="truncate">{genre.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
