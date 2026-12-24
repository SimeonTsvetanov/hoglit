// Hands numbers that only the moment knows to a style file: where the camera stands, where a button lies.
import type { RefCallback } from "react";

/** The values that a style file reads, by their names there. */
export type Measures = Readonly<Record<`--room-${string}`, string | number>>;

/**
 * Returns the ref that sets the values on its element, before it is painted.
 *
 * @example
 * <div className="room-camera" ref={placeBy({ "--room-x": "12px" })} />
 */
export function placeBy(measures: Measures): RefCallback<HTMLElement | SVGElement> {
  return (element) => {
    for (const [name, value] of Object.entries(measures)) {
      element?.style.setProperty(name, String(value));
    }
  };
}
