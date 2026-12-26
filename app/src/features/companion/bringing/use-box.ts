// How large an element is, so that the scene can be divided for it.
import { type RefCallback, useCallback, useState } from "react";

/** A size in CSS pixels. */
export interface Box {
  readonly width: number;
  readonly height: number;
}

/** Returns the ref for the element and its size, `undefined` until it is measured. Never the movement of what is around it. */
export function useBox(): readonly [RefCallback<HTMLElement>, Box | undefined] {
  const [box, setBox] = useState<Box>();
  const follow = useCallback((element: HTMLElement | null) => {
    if (element === null) return undefined;
    const measure = (): void => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width === 0 || height === 0) return;
      setBox((old) => (old?.width === width && old.height === height ? old : { width, height }));
    };
    measure(); // because the observer comes after the first paint
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return [follow, box];
}
