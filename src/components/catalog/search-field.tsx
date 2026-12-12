"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { catalogHref, parseCatalogUrl } from "@/lib/catalog/search-params";
import { useCatalogFilters } from "@/lib/catalog/use-catalog-filters";

/**
 * Buscador. Escribe `?q=` en la URL con debounce.
 *
 * La URL sigue siendo la fuente de verdad **de los resultados**, pero no del
 * texto que estás escribiendo, y esa separación es el punto de todo el
 * componente. Cuando el input se sincronizaba con la URL sin más, pasaba esto:
 * escribías `eld`, a los 300ms salía la navegación, seguías hasta `elden`, y al
 * llegar la respuesta de `eld` el input retrocedía a `eld` con el cursor al
 * final. Cada carga de resultados peleaba con lo que estabas tecleando.
 *
 * La regla es: **mientras el input tiene el foco, manda el input**. La URL solo
 * entra cuando el cambio viene de fuera (atrás/adelante del navegador, o los
 * links de "limpiar" del estado vacío), que es justo cuando el foco no está
 * aquí. Así teclear no depende de lo que tarde la navegación.
 *
 * Dos cosas que podrían escribirse con `useEffect` y no se hacen:
 * - El debounce vive en el `onChange`, porque es consecuencia de una acción del
 *   usuario, no de un render.
 * - La sincronización se hace ajustando el estado **durante el render** (el
 *   patrón de React para "la prop cambió"). En un efecto, el lint de React
 *   Compiler lo rechaza por los renders en cascada que provoca.
 *
 * `replace` y no `push`: cada letra no merece una entrada en el historial.
 */

const DEBOUNCE_MS = 300;

export function SearchField() {
  const router = useRouter();
  const filters = useCatalogFilters();
  const [text, setText] = useState(filters.q);
  const [escribiendo, setEscribiendo] = useState(false);
  const [pendiente, startTransition] = useTransition();
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Con el foco fuera, el input refleja la URL. Con el foco dentro, no se toca.
  if (!escribiendo && filters.q !== text) {
    setText(filters.q);
  }

  function alEscribir(value: string) {
    setText(value);

    if (temporizador.current !== null) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      startTransition(() => {
        // Los otros filtros se leen de `window.location` en el momento de
        // navegar, no del render que programó este temporizador: si entre tecla
        // y tecla marcas un género, publicar con los filtros capturados lo
        // desharía.
        const actuales = parseCatalogUrl(new URLSearchParams(window.location.search));
        // `scroll: false`: al filtrar, el usuario está mirando la barra, no el
        // principio de la página.
        router.replace(catalogHref(actuales, { q: value.trim() }), { scroll: false });
      });
    }, DEBOUNCE_MS);
  }

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <input
        type="search"
        value={text}
        onChange={(event) => alEscribir(event.target.value)}
        onFocus={() => setEscribiendo(true)}
        onBlur={() => setEscribiendo(false)}
        placeholder="Buscar juego"
        aria-label="Buscar juego por nombre"
        className="w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-foreground/40"
      />
      {pendiente && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-foreground/40"
        >
          …
        </span>
      )}
    </div>
  );
}
