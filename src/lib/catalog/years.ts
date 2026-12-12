import "server-only";
import { cacheLife } from "next/cache";
import { CATALOG_MIN_YEAR } from "./search-params";

/**
 * Los años que ofrece el filtro de año.
 *
 * Existe como scope `use cache` por una razón concreta de Next 16: `<YearFilter>`
 * es un Client Component y vive en el shell estático, y un Client Component que
 * llame a `new Date()` durante el render **rompe el prerender** con el error de
 * valor inestable (el mismo tipo de fallo que nos hizo quitar antd). La doc de
 * Next da justo este patrón: leer el reloj arriba, en el servidor, dentro de un
 * `use cache`, y pasar el resultado como prop.
 *
 * `cacheLife("max")` porque la lista solo cambia cuando cambia el año.
 */
export async function getYearOptions(): Promise<readonly number[]> {
  "use cache";
  cacheLife("max");

  // +1 para los juegos ya anunciados con fecha del año que viene.
  const newest = new Date().getFullYear() + 1;
  const years: number[] = [];
  for (let year = newest; year >= CATALOG_MIN_YEAR; year -= 1) years.push(year);
  return years;
}
