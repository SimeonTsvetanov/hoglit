// The ways in which the hedgehog stands while it opens a book or shuts it, while it starts a recording, and while it celebrates.
import { drawFigure, FIGURE_PARTS, HANDS_UP, type Pose } from "../bringing/draw-figure.ts";
import { findParts } from "../bringing/find-parts.ts";
import { MIDDLE, SCALE, SEAT } from "../bringing/stage.ts";

/** By so much its drawing is larger than itself on every side. */
const MARGIN = 20;
/** How large the whole drawing is in the units of the scene. */
export const SHEET_SIZE = (400 + 2 * MARGIN) * SCALE;
const PLACE = { x: (MIDDLE + MARGIN) * SCALE, y: (SEAT + MARGIN) * SCALE };

const STRAIGHT = { lean: 0, stretch: 1, nod: 0 } as const;

const POSES = {
  /** It comes. */
  comes: { ...STRAIGHT, ...HANDS_UP, mood: "surprised", look: [-12, 2] },
  /** It has the edge of the cover in both paws. */
  holds: { ...STRAIGHT, pawA: [38, 262], pawB: [92, 316], mood: "calm", look: [-16, 4], nod: -4 },
  /** The book is open. */
  cheers: { ...STRAIGHT, ...HANDS_UP, mood: "glad", look: [10, -6] },
  /** Something comes from above, and it holds its paws up for it. */
  waits: { ...STRAIGHT, ...HANDS_UP, mood: "surprised", look: [0, -14] },
  /** Its headphones are on, and its paws still at them. */
  hears: { ...STRAIGHT, pawA: [92, 196], pawB: [308, 196], mood: "calm", look: [0, 0] },
  /** It presses the button on the cover. */
  presses: {
    ...STRAIGHT,
    pawA: [-14, 104],
    pawB: [300, 312],
    mood: "calm",
    look: [-16, -4],
    nod: -4,
  },
  /** It likes what it hears. */
  hums: { ...STRAIGHT, pawA: [112, 316], pawB: [306, 198], mood: "glad", look: [0, 0] },
} as const satisfies Readonly<Record<string, Pose>>;

/** Names one of them. */
export type PoseName = keyof typeof POSES;

/** Returns the function that lets the hedgehog of this drawing stand in another way. */
export function poser(drawing: HTMLElement): (name: PoseName) => void {
  const parts = findParts(drawing, FIGURE_PARTS);
  return (name) => {
    drawFigure(parts, PLACE, POSES[name], 1);
  };
}
