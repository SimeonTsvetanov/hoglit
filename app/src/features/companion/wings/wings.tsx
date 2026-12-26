// The wings of the stage: what the scenes are drawn with waits here, out of sight, so that a scene can begin with the tap.
import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { isDrawn, whenDrawn } from "./when-drawn.ts";
import "./wings.css";

const all = new Set<Element>();

/** Tells whether everything that waits in the wings is there. Before that a book opens without the hedgehog. */
export const areWingsReady = (): boolean => all.size > 0 && Array.from(all).every(isDrawn);

/** Fetches what stands in it, which is drawn as in the scene, and keeps it at hand. */
export function Wings({ children }: { readonly children: ReactNode }): ReactNode {
  const wing = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const { current: drawing } = wing;
    if (drawing === null) return undefined;
    const over = new AbortController();
    all.add(drawing);
    whenDrawn(drawing, over.signal, () => undefined);
    return () => {
      over.abort();
      all.delete(drawing);
    };
  }, []);
  // Beside the app and not in it: a screen that is out of sight draws nothing.
  return createPortal(
    <svg className="wings" aria-hidden="true" ref={wing}>
      {children}
    </svg>,
    document.body,
  );
}
