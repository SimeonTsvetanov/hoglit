// The pages of a book on a roll, one below the other: a box for each from the beginning on, and a picture in those near the window.
import type { FixedPages, Result } from "@app/core/contracts";
import { createLeaf, type Leaf, type LeafPlace } from "../leaf.ts";
import { pointsIn } from "../points.ts";

/** What they are made of. */
interface RollPagesParts {
  readonly strip: HTMLElement;
  readonly fixedPages: FixedPages;
  readonly pageCount: number;
  /** Does what gives a page another height, so that the reader notices nothing. */
  readonly keepStill: (change: () => void) => void;
}

/** One page: its number, until its picture is there. */
interface PageBox {
  readonly element: HTMLElement;
  /** "3 / 9". */
  readonly name: string;
  leaf?: Leaf | undefined;
  /** So wide it was when its picture was asked for. */
  drawnFor: number;
}

/** A part of the roll, in CSS pixels from its beginning. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

/** Between two pages. */
const GAP = 8;
/** A page so many times as high as wide is a part of a long picture, which goes on without a gap in the next one. */
const LONG_PICTURE = 2.5;
/** The shape of a page before any has been drawn. Afterwards all are thought to be like the first of them. */
const USUAL_SHAPE = "5 / 7";
const SHAPE_NAME = "--page-shape";
/** Nobody sees that a picture is so little too small. */
const NEARLY = 0.98;

const PLACE: LeafPlace = { left: "0", width: "100%", objectPosition: "center" };

/** Holds the pages of one book. */
export class RollPages {
  readonly #parts: RollPagesParts;
  readonly #boxes: readonly PageBox[];
  #isShapeKnown = false;

  constructor(parts: RollPagesParts) {
    const { strip, pageCount } = parts;
    this.#parts = parts;
    strip.style.setProperty(SHAPE_NAME, USUAL_SHAPE);
    this.#boxes = Array.from({ length: pageCount }, (_, page) =>
      createBox(`${String(page + 1)} / ${String(pageCount)}`),
    );
    strip.append(...this.#boxes.map(({ element }) => element));
  }

  /** Returns where a page begins, and how high it is. */
  where(page: number): { readonly top: number; readonly height: number } {
    const { offsetTop: top = 0, offsetHeight: height = 0 } = this.#boxes[page]?.element ?? {};
    return { top, height };
  }

  /** Returns the page on which a line lies. */
  pageAt(line: number): number {
    return Math.max(
      0,
      this.#boxes.findLastIndex(({ element }) => element.offsetTop <= line),
    );
  }

  /** Lists the pages that reach into a stretch. */
  within({ from, to }: Stretch): readonly number[] {
    const pages: number[] = [];
    for (let page = this.pageAt(from); page < this.#boxes.length; page += 1) {
      const { top, height } = this.where(page);
      if (top >= to) break;
      if (top + height > from) pages.push(page);
    }
    return pages;
  }

  /** Says whether a page has to be drawn, for the first time or because it is larger now. */
  isBare(page: number): boolean {
    const box = this.#boxes[page];
    return box !== undefined && box.drawnFor < box.element.offsetWidth * NEARLY;
  }

  /** Draws a page as sharp as it is seen. Fails only when the file is out of reach. */
  async draw(page: number): Promise<Result<void>> {
    const box = this.#boxes[page];
    if (box === undefined) return { ok: true, value: undefined };
    const { element, name } = box;
    const leaf = (box.leaf ??= createLeaf(this.#parts.fixedPages, page, name, PLACE));
    box.drawnFor = element.offsetWidth;
    const drawn = await leaf.draw(pointsIn(sizeOf(element)));
    if (box.leaf !== leaf) return drawn; // it is far away by now
    if (!drawn.ok) {
      box.drawnFor = 0;
      return drawn;
    }
    this.#shape(element, leaf);
    if (leaf.element.parentNode !== element) element.replaceChildren(leaf.element);
    return leaf.draw(pointsIn(sizeOf(element))); // only now one knows how high it is
  }

  /** Gives back the pictures of the pages outside of a stretch. */
  releaseBeyond(stretch: Stretch): void {
    const kept = new Set(this.within(stretch));
    for (const [page, box] of this.#boxes.entries()) if (!kept.has(page)) release(box);
  }

  release(): void {
    this.#boxes.forEach(release);
  }

  #shape({ style }: HTMLElement, leaf: Leaf): void {
    const picture = leaf.picture();
    if (picture === undefined) return; // a damaged page is as high as the others
    const { width, height } = picture;
    const shape = `${String(width)} / ${String(height)}`;
    if (style.aspectRatio === shape) return;
    this.#parts.keepStill(() => {
      if (!this.#isShapeKnown) this.#parts.strip.style.setProperty(SHAPE_NAME, shape);
      this.#isShapeKnown = true;
      style.aspectRatio = shape;
      style.marginBottom = height > width * LONG_PICTURE ? "0" : `${String(GAP)}px`;
    });
  }
}

function createBox(name: string): PageBox {
  const element = document.createElement("div");
  Object.assign(element.style, {
    ...{
      position: "relative",
      aspectRatio: `var(${SHAPE_NAME})`,
      marginBottom: `${String(GAP)}px`,
    },
    ...{ display: "grid", placeItems: "center", overflow: "hidden" },
  });
  element.textContent = name;
  return { element, name, drawnFor: 0 };
}

function release(box: PageBox): void {
  if (box.leaf === undefined) return;
  box.leaf.release();
  box.leaf = undefined;
  box.drawnFor = 0;
  box.element.textContent = box.name;
}

const sizeOf = ({ offsetWidth: width, offsetHeight: height }: HTMLElement) => ({ width, height });
