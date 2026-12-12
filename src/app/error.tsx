"use client";

// TODO: diseño real del error. `error.tsx` tiene que ser Client Component.
export default function CatalogError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h2 className="text-xl font-semibold">No se pudo cargar el catálogo</h2>
      <p className="mt-2 opacity-70">{error.message}</p>
      <button type="button" onClick={reset} className="mt-6 underline">
        Reintentar
      </button>
    </div>
  );
}
