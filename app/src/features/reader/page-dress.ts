// How the pages of a book look: what the reader has chosen, and for the rest what is usual.
import type { PageDress } from "@app/core/contracts";
import {
  highlightOn,
  MARK_TONES,
  type ReadingSettings,
  type Rgb,
  writeHex,
} from "@app/core/library";
import { USUAL, usualSize } from "./text-steps.ts";

/**
 * Returns the dress of the pages. The three colours are those of `.reader-host` in ui/reader-screen.css, because only there
 * the page colour with its name becomes colours.
 *
 * @param host - The element that the pages will fill, already in the window and with its `data-page-colour`.
 * @param font - The one that has come (follow-font.ts), which is not always the chosen one yet.
 * @param columns - How many pages of text stand side by side: `placeText` says it.
 */
export function readDress(
  host: HTMLElement,
  settings: ReadingSettings,
  { font, columns }: Pick<PageDress, "font" | "columns">,
): PageDress {
  const style = getComputedStyle(host);
  return {
    font,
    size: settings.size ?? usualSize(),
    lineSpacing: settings.lineSpacing ?? USUAL.lineSpacing,
    margins: settings.margins ?? USUAL.margins,
    textColour: style.color,
    linkColour: style.getPropertyValue("--look-link-on-paper").trim(),
    paperColour: style.backgroundColor,
    markColours: markColours(style.color, style.backgroundColor),
    usesPublisherStyle: settings.usesPublisherStyle ?? USUAL.usesPublisherStyle,
    columns,
    flow: settings.flow ?? USUAL.flow,
    fit: settings.fit,
    usesHyphens: settings.usesHyphens ?? USUAL.usesHyphens,
  };
}

/** Whether the pages look the same with both. The warm light lies over them and changes nothing on them. */
export function dressAlike(one: ReadingSettings, other: ReadingSettings): boolean {
  const ofPages = (settings: ReadingSettings): string =>
    JSON.stringify({ ...settings, warmLight: undefined, turnsWithVolume: undefined });
  return ofPages(one) === ofPages(other);
}

/** Returns the ground of every kind of mark on this paper, by its name. */
function markColours(textColour: string, paperColour: string): PageDress["markColours"] {
  const on = { ink: readRgb(textColour), paper: readRgb(paperColour) };
  return Object.fromEntries(MARK_TONES.map((code) => [code, writeHex(highlightOn(code, on))]));
}

/** Reads `rgb(1, 2, 3)`, as a browser writes every colour of ours. */
function readRgb(colour: string): Rgb {
  const [red = 0, green = 0, blue = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);
  return [red, green, blue];
}
