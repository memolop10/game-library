import "server-only";
import axios, { AxiosError } from "axios";
import type { z } from "zod";
import { RawgError, redact } from "./errors";
import { rawgErrorSchema } from "@/types/rawg";

/**
 * Instancia de axios para RAWG. **Solo servidor.**
 *
 * La key va como query param en cada petición porque RAWG no acepta ninguna otra
 * forma: en un header `Authorization` responde 401.
 *
 * `rawgGet` es el único sitio por donde pasan las peticiones, y por eso es el
 * único sitio que toca la key. Valida con `safeParse` antes de devolver nada:
 * una respuesta a medias no sale de aquí.
 */

const BASE_URL = process.env.RAWG_API_URL ?? "https://api.rawg.io/api";

/** Techo de RAWG, no una preferencia: pedir más de 40 no trae más de 40. */
export const RAWG_MAX_PAGE_SIZE = 40;

/** Un reintento de más no arregla una caída, y hace esperar al usuario el doble. */
const INTENTOS = 2;
const REINTENTO_MS = 400;

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 10_000,
  headers: { Accept: "application/json" },
});

/** Valores que RAWG acepta en la query. Los `undefined` no se envían. */
export type RawgQuery = Record<string, string | number | undefined>;

function apiKey(): string {
  const key = process.env.RAWG_API_KEY;
  if (!key) {
    throw new RawgError(
      "unauthorized",
      "Falta RAWG_API_KEY. Copia .env.example a .env.local y pon tu key de https://rawg.io/apidocs.",
    );
  }
  return key;
}

/**
 * Mensaje que RAWG manda en el cuerpo del error, si viene en una de las dos
 * formas conocidas. Se pasa por `redact()` porque es texto que no escribimos.
 */
function bodyMessage(data: unknown): string | null {
  const parsed = rawgErrorSchema.safeParse(data);
  if (!parsed.success) return null;
  const message = "detail" in parsed.data ? parsed.data.detail : parsed.data.error;
  return redact(message);
}

/**
 * `GET` a RAWG validado contra un schema.
 *
 * Nunca reenvía el `AxiosError`: lo traduce a un `RawgError` con un mensaje
 * propio. Es lo que mantiene la key fuera de los logs (ver `errors.ts`).
 */
export async function rawgGet<T extends z.ZodType>(
  path: string,
  schema: T,
  query: RawgQuery = {},
): Promise<z.infer<T>> {
  const data = await getWithRetry(path, query);

  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    // Solo el primer issue: con un `results[]` de 40 juegos, volcarlos todos
    // llena el log sin decir nada nuevo.
    const [issue] = parsed.error.issues;
    throw new RawgError(
      "invalid-response",
      `La respuesta de ${path} no cuadra con el schema: ${issue.path.join(".") || "(raíz)"} ${issue.message}`,
    );
  }

  return parsed.data;
}

/**
 * Un reintento ante fallos transitorios.
 *
 * No es precaución teórica: con el timeout en 10s y RAWG respondiendo a /games en
 * ~1.8s, un pico puntual dio un ECONNABORTED que mandó el catálogo entero al
 * `error.tsx`. Son peticiones GET sin efectos, así que repetirlas es seguro.
 *
 * Solo se reintenta lo que puede cambiar al repetirlo: un timeout, un DNS que
 * falló o un 5xx. Un 404 o un 401 van a dar lo mismo las veces que se pidan.
 */
async function getWithRetry(path: string, query: RawgQuery): Promise<unknown> {
  const key = apiKey();

  for (let intento = 1; intento <= INTENTOS; intento += 1) {
    try {
      const response = await http.get<unknown>(path, {
        params: { ...query, key },
      });
      return response.data;
    } catch (error) {
      const rawgError = toRawgError(error, path);
      if (intento === INTENTOS || !esTransitorio(rawgError)) throw rawgError;
      await esperar(REINTENTO_MS * intento);
    }
  }

  // Inalcanzable: la última vuelta del bucle siempre devuelve o lanza.
  throw new RawgError("network", `No se pudo pedir ${path}.`);
}

function esTransitorio(error: RawgError): boolean {
  return error.kind === "network" && (error.status === null || error.status >= 500);
}

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** `AxiosError` -> `RawgError`, sin arrastrar nada que lleve la key. */
function toRawgError(error: unknown, path: string): RawgError {
  if (!(error instanceof AxiosError)) {
    return new RawgError("network", `Fallo inesperado pidiendo ${path}.`);
  }

  const status = error.response?.status ?? null;
  const detail = bodyMessage(error.response?.data);

  if (status === 404) {
    return new RawgError("not-found", detail ?? `${path} no existe en RAWG.`, 404);
  }

  if (status === 401) {
    return new RawgError(
      "unauthorized",
      `RAWG rechazó la key: ${detail ?? "401 sin detalle"}.`,
      401,
    );
  }

  if (status !== null) {
    return new RawgError(
      "network",
      `RAWG respondió ${status} a ${path}${detail ? `: ${detail}` : "."}`,
      status,
    );
  }

  // Sin respuesta: timeout, DNS, RAWG caído. `error.message` puede traer la URL
  // (y con ella la key) en los fallos de DNS, así que se usa solo el código.
  return new RawgError("network", `No hubo respuesta de RAWG en ${path} (${error.code ?? "sin código"}).`);
}
