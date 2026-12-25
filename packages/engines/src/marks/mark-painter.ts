// Paints behind letters without touching the page: the browser is told which ranges to colour (CSS Custom Highlight API), so no
// element comes into the text of the book, no line moves, and a range stays on its letters through every new layout.
import type { PageMark } from "@app/core/contracts";

/** A mark with the letters on which it lies. */
export interface DrawnMark extends Pick<PageMark, "id" | "tone" | "isOnlySeen"> {
  readonly range: Range;
}

/** The colours behind the letters of one document. */
export interface MarkPainter {
  /** Draws these marks in the place of those before. Where two overlap, the later one is seen. */
  readonly draw: (marks: readonly DrawnMark[]) => void;
  /** Returns the id of the mark at a point of the document that can be touched, or nothing. */
  readonly findAt: (x: number, y: number) => string | undefined;
}

/** How far beside the letters a finger may land, in CSS pixels: the colour is no higher than a line of small text. */
const NEAR = 6;

/** Colours of one tone share a name, because the browser wants one for each colour. */
const nameOf = (tone: string): string => `mark-${tone}`;

/**
 * Makes the painter of a document.
 *
 * @remarks
 * Firefox can do it from 140 on. An older one shows the text without colours, and `findAt` still finds the mark.
 */
export function createMarkPainter(frame: Document): MarkPainter {
  let drawn: readonly DrawnMark[] = [];
  let names: readonly string[] = [];
  return {
    draw: (marks) => {
      drawn = marks;
      const view = frame.defaultView;
      if (view === null || !("highlights" in view.CSS)) return;
      const { highlights } = view.CSS;
      for (const name of names) highlights.delete(name);
      const tones = Map.groupBy(marks, ({ tone }) => tone);
      names = [...tones.keys()].flatMap((tone) => (tone === undefined ? [] : [nameOf(tone)]));
      for (const [tone, ofTone] of tones) {
        if (tone === undefined) continue;
        // Of its own window: it refuses one that was made in ours.
        const highlight = new view.Highlight(...ofTone.map(({ range }) => range));
        highlight.priority = Math.max(...ofTone.map((mark) => marks.indexOf(mark)));
        highlights.set(nameOf(tone), highlight);
      }
    },
    findAt: (x, y) => {
      const isNear = ({ left, right, top, bottom }: DOMRect): boolean =>
        x >= left - NEAR && x <= right + NEAR && y >= top - NEAR && y <= bottom + NEAR;
      return drawn.findLast(
        ({ tone, isOnlySeen, range }) =>
          tone !== undefined && isOnlySeen !== true && [...range.getClientRects()].some(isNear),
      )?.id;
    },
  };
}

/** Returns the styles that give each tone its colour. */
export function styleOfMarks(colours: Readonly<Record<string, string>>): string {
  return Object.entries(colours)
    .map(
      ([tone, colour]) =>
        `::highlight(${CSS.escape(nameOf(tone))}) { background-color: ${colour}; }`,
    )
    .join("\n");
}
