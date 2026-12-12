/**
 * Esqueleto con la misma grilla y la misma forma de card que <GameGrid> para que
 * no salte el layout cuando el `<Suspense>` del catálogo resuelve.
 *
 * 8 huecos = dos filas completas en escritorio (4 columnas).
 */
export function ResultsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-foreground/10 bg-foreground/5"
        >
          <div className="aspect-video animate-pulse bg-foreground/10" />
          <div className="flex flex-col gap-2 p-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-foreground/10" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-foreground/10" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-foreground/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
