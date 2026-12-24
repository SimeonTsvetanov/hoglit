// The one way in which a box that does not fit gets a style of ours. What needs one is found in fit-boxes.ts and in
// divide-tables.ts.
import type { StyledElement } from "./cleaning/clean-chapter.ts";

/** What does not fit, and the style that makes it. */
export interface Remedy {
  readonly element: StyledElement;
  readonly property: "zoom" | "display" | "max-width";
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
