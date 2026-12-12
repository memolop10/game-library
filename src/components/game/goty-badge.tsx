import type { GotyAward } from "@/data/goty";

/**
 * Badge de GOTY. Compartido por la card del catálogo y la vista de detalle.
 *
 * No consulta nada: los premios llegan ya resueltos desde la capa de datos. Si
 * el array está vacío no renderiza nada, así que quien lo usa no necesita
 * envolverlo en un condicional.
 *
 * Hoy ningún slug del dataset tiene dos premios, pero el type lo permite (la
 * idea es poder añadir BAFTA o DICE sin cambiar la forma del dato), así que
 * `detailed` existe para la vista de detalle, que sí los lista con su certamen.
 */
export function GotyBadge({
  awards,
  detailed = false,
  className = "",
}: {
  awards: readonly GotyAward[];
  detailed?: boolean;
  className?: string;
}) {
  if (awards.length === 0) return null;

  const texto = detailed
    ? awards.map((a) => `${a.award} ${a.year}`).join(" · ")
    : `GOTY ${awards.map((a) => a.year).join(" · ")}`;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950 shadow-sm ${className}`}
    >
      <span aria-hidden="true">🏆</span>
      {texto}
    </span>
  );
}
