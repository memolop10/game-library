/**
 * Punto de entrada de los types. Lo de dominio (`./game`) es lo que consume la
 * UI; lo de `./rawg` son los schemas de la API y casi solo lo necesita
 * `src/lib/rawg/`.
 */
export * from "./game";
export * from "./rawg";
