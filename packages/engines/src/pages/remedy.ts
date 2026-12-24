// Sets a style of ours on one element so that it wins over everything else, and can take it back. fit-boxes.ts,
// fit-headings.ts and divide-tables.ts say which element needs one.
import type { StyledElement } from "./cleaning/clean-chapter.ts";

/** An element that does not fit, and the style that makes it fit. */
export interface Remedy {
  readonly element: StyledElement;
  /** No shorthand such as `margin`: its old value could not be read back when the book has set only a part of it. */
  readonly property:
    "zoom" | "letter-spacing" | "display" | "width" | "max-width" | "margin-left" | "margin-right";
  readonly value: string;
}

/** Sets the style, and returns the function that takes it back. */
export function applyRemedy({ element: { style }, property, value }: Remedy): () => void {
  // The element can have a style of its own there. Where it has none, "" takes ours away.
  const before = [style.getPropertyValue(property), style.getPropertyPriority(property)] as const;
  style.setProperty(property, value, "important");
  return () => {
    style.setProperty(property, ...before);
  };
}
