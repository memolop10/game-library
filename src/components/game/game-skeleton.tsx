/**
 * Esqueleto del detalle. Tiene que cuadrar con la forma real de `<GameDetail>`
 * —portada y título arriba, dos columnas debajo— para que no salte el layout
 * cuando el `<Suspense>` resuelve. Mismo criterio que `<ResultsSkeleton>`.
 *
 * Forma parte del shell estático, así que es determinista: nada de aleatorios
 * ni de leer el reloj aquí dentro.
 */
export function GameSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,320px)_1fr] sm:items-end">
        <div className="aspect-video animate-pulse rounded-xl bg-foreground/10 sm:aspect-[3/4]" />
        <div className="flex flex-col gap-3">
          <div className="h-5 w-40 animate-pulse rounded-full bg-foreground/10" />
          <div className="h-9 w-3/4 animate-pulse rounded bg-foreground/10" />
          <div className="h-4 w-32 animate-pulse rounded bg-foreground/10" />
        </div>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[2fr_1fr]">
        <div className="space-y-3">
          <div className="h-6 w-28 animate-pulse rounded bg-foreground/10" />
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-foreground/10" />
          ))}
        </div>
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-xl bg-foreground/10" />
          <div className="h-52 animate-pulse rounded-xl bg-foreground/10" />
        </div>
      </div>
    </div>
  );
}
