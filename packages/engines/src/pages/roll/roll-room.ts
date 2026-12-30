// How large a piece of a roll is: as wide as one page, and as high as its text.
import type { PageDress } from "@app/core/contracts";
import { writeMeasures } from "../frame-measures.ts";
import type { PieceInBook } from "../near-chapters.ts";
import { ABOVE_AND_BELOW, widestOnRoll } from "../page-margins.ts";
import { PICTURE_HEIGHT_NAME, WINDOW_HEIGHT } from "../page-styles.ts";

/** The dress, and the window over the roll. */
export interface RollRoom {
  readonly dress: PageDress;
  readonly width: number;
  readonly height: number;
}

/** What stays free above the first line of a chapter and below its last one. */
const BETWEEN_CHAPTERS = 2 * ABOVE_AND_BELOW;

/** How wide the frame of a piece is, with the margins beside its text. */
export const widthOf = ({ dress, width }: RollRoom): number => Math.min(width, widestOnRoll(dress));

/**
 * Lets the text of a frame lie flat: no columns, no height of its own, and lines that run across. On the elements themselves, because there
 * no style of the book can win.
 */
export function lieFlat(frame: Document, room: RollRoom, { pieces, piece }: PieceInBook): void {
  const { documentElement: root, body } = frame;
  const [above, below] = [piece === 0, piece === pieces.length - 1].map((isEdge) =>
    isEdge ? BETWEEN_CHAPTERS : 0,
  );
  const beside = `${String(room.dress.margins)}px`;
  force(root, {
    ...FLAT,
    padding: `${String(above)}px ${beside} ${String(below)}px`,
    overflow: "hidden",
    "overflow-wrap": "break-word",
  });
  // A body with a flow of its own keeps the margins of its first and last paragraph inside.
  force(body, { ...FLAT, display: "flow-root" });
  writeMeasures(frame, widthOf(room));
  root.style.setProperty(WINDOW_HEIGHT, `${String(room.height)}px`);
  root.style.setProperty(PICTURE_HEIGHT_NAME, `${String(room.height - 2 * ABOVE_AND_BELOW)}px`);
}

const FLAT = {
  "box-sizing": "border-box",
  "writing-mode": "horizontal-tb",
  columns: "auto",
  position: "static",
  float: "none",
  width: "auto",
  height: "auto",
  "min-height": "0",
  "max-height": "none",
  "max-width": "none",
  margin: "0",
  border: "0",
};

function force({ style }: HTMLElement, wanted: Readonly<Record<string, string>>): void {
  for (const [name, value] of Object.entries(wanted)) style.setProperty(name, value, "important");
}
