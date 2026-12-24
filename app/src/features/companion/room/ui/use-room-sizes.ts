// Measures the page of the room and the words that stand over it.
import { type RefCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RoomSizes } from "../camera.ts";
import type { Box } from "../places.ts";

type Part = keyof RoomSizes;

interface MeasuredRoom {
  /** `undefined` until the first measure, which comes before anything is painted. */
  readonly sizes: RoomSizes | undefined;
  /** The refs for the elements that have the sizes. */
  readonly refs: Readonly<Record<Part, RefCallback<HTMLElement>>>;
}

/** Without its movement: a panel slides in, and the camera goes where it will stand. */
const boxOf = (element: HTMLElement): Box => ({
  x: element.offsetLeft,
  y: element.offsetTop,
  width: element.offsetWidth,
  height: element.offsetHeight,
});

/** Returns the sizes, and measures again whenever one of them changes. */
export function useRoomSizes(): MeasuredRoom {
  const [sizes, setSizes] = useState<RoomSizes>();
  const elements = useRef(new Map<Part, HTMLElement>());
  const { measure, refs } = useMemo(() => {
    const measure = (): void => {
      const [page, name, panel] = (["page", "name", "panel"] as const).map((part) =>
        elements.current.get(part),
      );
      if (page === undefined || name === undefined || page.clientWidth === 0) return;
      setSizes({ page: boxOf(page), name: boxOf(name), panel: panel && boxOf(panel) });
    };
    const observer = new ResizeObserver(measure);
    const follow =
      (part: Part): RefCallback<HTMLElement> =>
      (element) => {
        if (element === null) return undefined;
        elements.current.set(part, element);
        observer.observe(element);
        return () => {
          elements.current.delete(part);
          observer.unobserve(element);
        };
      };
    return {
      measure,
      refs: { page: follow("page"), name: follow("name"), panel: follow("panel") },
    };
  }, []);
  // The observer comes after the first paint, and the name would stand for a moment on an empty page.
  useLayoutEffect(measure, [measure]);
  return { sizes, refs };
}
