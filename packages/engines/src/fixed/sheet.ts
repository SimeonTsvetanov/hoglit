// The one or two pages that are seen together.
import type { FixedPages, Result } from "@app/core/contracts";
import { pointsIn } from "./points.ts";
import { createLeaf, type Leaf, type LeafPlace } from "./leaf.ts";
import type { SpreadPages } from "./spreads.ts";
import type { Size, View } from "./zoom.ts";

/** What a sheet is made of. */
interface SheetParts {
  readonly pages: SpreadPages;
  readonly pageCount: number;
  readonly fixedPages: FixedPages;
}

/** Pages that are seen together, as one element that fills the window. */
export interface Sheet {
  readonly element: HTMLElement;
  /** Draws them for a window of this size, seen so many times as large. */
  readonly draw: (window: Size, scale: number) => Promise<Result<void>>;
  /** Returns how large they are together when they are seen whole. */
  readonly sizeIn: (window: Size) => Size;
  readonly look: (view: View) => void;
  readonly release: () => void;
}

/** Makes the elements. Two pages touch in the middle of the window, as in a book. */
export function createSheet({ pages, pageCount, fixedPages }: SheetParts): Sheet {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "absolute", top: "0", width: "100%", height: "100%" });
  const leaves = pages.map((page, index) =>
    createLeaf(
      fixedPages,
      page,
      `${String(page + 1)} / ${String(pageCount)}`,
      // The first page stands on the side from which one reads.
      pages.length === 1
        ? ALONE
        : HALVES[(fixedPages.direction === "ltr") === (index === 0) ? 0 : 1],
    ),
  );
  element.append(...leaves.map((leaf) => leaf.element));
  const roomIn = ({ width, height }: Size): Size => ({ width: width / pages.length, height });
  return {
    element,
    draw: (window, scale) => drawAll(leaves, roomIn(window), scale),
    sizeIn: (window) => {
      const sizes = leaves.map((leaf) => leaf.sizeIn(roomIn(window)));
      return {
        width: sizes.reduce((sum, { width }) => sum + width, 0),
        height: Math.max(...sizes.map(({ height }) => height)),
      };
    },
    look: ({ scale, x, y }) => {
      element.style.transform =
        scale === 1 ? "" : `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
    },
    release: () => {
      for (const leaf of leaves) leaf.release();
      element.remove();
    },
  };
}

const ALONE: LeafPlace = { left: "0", width: "100%", objectPosition: "center" };
const HALVES = [
  { left: "0", width: "50%", objectPosition: "right center" },
  { left: "50%", width: "50%", objectPosition: "left center" },
] as const satisfies readonly LeafPlace[];

async function drawAll(leaves: readonly Leaf[], room: Size, scale: number): Promise<Result<void>> {
  const points = pointsIn(room, scale);
  const drawn = await Promise.all(leaves.map((leaf) => leaf.draw(points)));
  return drawn.find(({ ok }) => !ok) ?? { ok: true, value: undefined };
}
