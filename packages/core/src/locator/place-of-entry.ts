// The way from an entry of the contents to a place in the text.
import type { Locator, Outline, TextPoint } from "../contracts/index.ts";

/** Makes a place of an entry in the contents. It has no words around it, so the count and the share lead there. */
export function placeOfEntry(
  outline: Outline | undefined,
  { chapter, charactersBefore }: TextPoint,
  countingRule: number,
): Locator {
  const length = outline?.chapters[chapter]?.characters ?? 0;
  return {
    chapter,
    charactersBefore,
    countingRule: outline?.countingRule ?? countingRule,
    around: { before: "", after: "" },
    progress: length === 0 ? 0 : Math.min(1, charactersBefore / length),
  };
}
