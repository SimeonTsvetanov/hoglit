// The steps in which the sheet "Text" changes the pages, and what the pages have before the reader has chosen anything. The
// storage keeps the number and not the step, so a step can change without changing a book.
import type { PageDress } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import type { ReaderKey } from "./words.ts";

/** One step: what the reader calls it, and its value. */
export interface TextStep {
  readonly name: ReaderKey;
  readonly value: number;
}

/** The sizes of the letters, in CSS pixels. */
export const SIZES: readonly TextStep[] = [
  { name: "size.1", value: 14 },
  { name: "size.2", value: 16 },
  { name: "size.3", value: 18 },
  { name: "size.4", value: 21 },
  { name: "size.5", value: 24 },
  { name: "size.6", value: 28 },
  { name: "size.7", value: 34 },
];

/** The heights of a line, times the size. */
export const LINE_SPACINGS: readonly TextStep[] = [
  { name: "lines.1", value: 1.3 },
  { name: "lines.2", value: 1.5 },
  { name: "lines.3", value: 1.75 },
  { name: "lines.4", value: 2 },
];

/** The free space on each side of the text, in CSS pixels. */
export const MARGINS: readonly TextStep[] = [
  { name: "margins.1", value: 12 },
  { name: "margins.2", value: 24 },
  { name: "margins.3", value: 40 },
  { name: "margins.4", value: 60 },
];

/** The marks on the line of the warm light, in percent. On white they are about a lamp of 5300, 4100 and 2700 kelvin. */
export const WARM_LIGHTS = [
  { name: "warm.off", value: 0 },
  { name: "warm.weak", value: 25 },
  { name: "warm.medium", value: 50 },
  { name: "warm.strong", value: 100 },
] as const satisfies readonly TextStep[];

/** What a page has as long as the reader has chosen nothing. */
export const USUAL = {
  lineSpacing: 1.5,
  margins: 24,
  usesPublisherStyle: true,
  // Whole words: a divided one is read with more effort, and who wants straighter lines switches it on (DECISIONS, 2026-12-28).
  usesHyphens: false,
  // As in a book of paper. Who would rather scroll says so (DECISIONS, 2026-12-29).
  flow: "pages",
  warmLight: 0,
  turnsWithVolume: true,
} as const satisfies Partial<PageDress> & Pick<ReadingSettings, "warmLight" | "turnsWithVolume">;

/** Returns the usual size, in CSS pixels: that of the texts of the app, which grows with the setting of the browser. */
export function usualSize(): number {
  const root = getComputedStyle(document.documentElement);
  return Number.parseFloat(root.getPropertyValue("--text-body")) * Number.parseFloat(root.fontSize);
}

/** Returns the step that is nearest to a value. An older app, or the browser, can have given one between two steps. */
export function stepNear(steps: readonly TextStep[], value: number): TextStep | undefined {
  const farFrom = (step: TextStep): number => Math.abs(step.value - value);
  return steps.toSorted((one, other) => farFrom(one) - farFrom(other))[0];
}

/** Returns the next step below or above a value, or nothing at the end. */
export function stepBeside(
  steps: readonly TextStep[],
  value: number,
  way: "less" | "more",
): TextStep | undefined {
  return way === "more"
    ? steps.find((step) => step.value > value)
    : steps.findLast((step) => step.value < value);
}
