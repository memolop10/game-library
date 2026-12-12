/**
 * Metascore de Metacritic. Compartido por la card y la vista de detalle.
 *
 * Devuelve `null` si no hay nota, que es el caso normal: RAWG trae `metacritic`
 * vacío en 2 de cada 3 juegos (317 de 480 en la muestra). Solo los juegos con
 * prensa lo tienen, así que en la card aparece y desaparece.
 *
 * Los colores son la convención de Metacritic (verde ≥75, amarillo 50–74, rojo
 * por debajo) y no se mezclan con la nota de la comunidad RAWG, que va de 0 a 5
 * y es otra fuente.
 */
export function MetacriticScore({
  score,
  className = "",
}: {
  score: number | null;
  className?: string;
}) {
  if (score === null) return null;

  const color =
    score >= 75
      ? "border-green-500/50 text-green-600 dark:text-green-400"
      : score >= 50
        ? "border-yellow-500/50 text-yellow-600 dark:text-yellow-400"
        : "border-red-500/50 text-red-600 dark:text-red-400";

  return (
    <span
      className={`rounded border px-1.5 text-xs font-semibold ${color} ${className}`}
    >
      {score}
      <span className="sr-only"> en Metacritic</span>
    </span>
  );
}
