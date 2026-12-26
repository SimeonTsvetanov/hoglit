// One page as an element: a picture that stands whole in the room it is given.
import type { FixedPages, PageRoom, Picture, Result } from "@app/core/contracts";
import { fitInto, type Size } from "./zoom.ts";

/** One page on its way to the window. */
export interface Leaf {
  readonly element: HTMLElement;
  /**
   * Draws it for so many points, unless it is sharp enough for them already. A damaged page leaves its number.
   *
   * @returns A failure only when the file is out of reach: another try can find it again.
   */
  readonly draw: (room: PageRoom) => Promise<Result<void>>;
  /** Returns how large it is when it stands whole in a room. */
  readonly sizeIn: (room: Size) => Size;
  /** Gives the memory of the picture back. */
  readonly release: () => void;
}

/** Where a leaf stands on its sheet, in the words of CSS. */
export type LeafPlace = Pick<CSSStyleDeclaration, "width" | "left" | "objectPosition">;

const DONE: Result<void> = { ok: true, value: undefined };

/** Then the page is broken, and not the way to its file: the others can be read. */
const DAMAGE: ReadonlySet<string> = new Set(["READER_FILE_DAMAGED", "READER_FILE_TOO_LARGE"]);

/**
 * Makes the element of a page. It is empty until `draw`.
 *
 * @param name - What stands in its place when it cannot be drawn, and what a screen reader says.
 */
export function createLeaf(
  { draw }: FixedPages,
  page: number,
  name: string,
  { objectPosition, ...place }: LeafPlace,
): Leaf {
  const element = document.createElement("div");
  Object.assign(element.style, {
    ...{ position: "absolute", top: "0", height: "100%", ...place },
    ...{ display: "grid", placeItems: "center" }, // for the number of a damaged page
  });
  let image: HTMLImageElement | undefined;
  let drawnFor = 0;
  /** The last work, which may still be going on: whoever asks for the same waits for it. */
  let drawing = Promise.resolve(DONE);
  let isReleased = false;
  const isGone = (): boolean => isReleased;
  const letGo = (): void => {
    if (image !== undefined) URL.revokeObjectURL(image.src);
  };
  const show = (next: HTMLImageElement): void => {
    dressImage(next, name, objectPosition);
    element.replaceChildren(next);
    letGo();
    image = next;
  };
  /** Whether the picture that is there can be bettered: one that came smaller than it was asked for is all there is. */
  const isSharp = (width: number): boolean =>
    width <= drawnFor || (image !== undefined && image.naturalWidth < drawnFor * 0.9);
  const drawFor = async (wanted: number, room: PageRoom): Promise<Result<void>> => {
    const before = drawnFor;
    drawnFor = wanted;
    const drawn = await draw(page, room);
    if (isGone()) return DONE;
    if (!drawn.ok && !DAMAGE.has(drawn.error.code)) {
      drawnFor = before;
      return drawn;
    }
    const next = drawn.ok ? await decode(drawn.value) : undefined;
    if (next !== undefined && isGone()) URL.revokeObjectURL(next.src);
    else if (next !== undefined) show(next);
    else if (image === undefined) element.textContent = name;
    return DONE;
  };
  return {
    element,
    sizeIn: (room) =>
      image === undefined
        ? room
        : fitInto(room, { width: image.naturalWidth, height: image.naturalHeight }),
    draw: (room) => {
      const wanted = image === undefined ? room.width : fitInto(room, sizeOf(image)).width;
      if (!isSharp(wanted)) drawing = drawFor(wanted, room);
      return drawing;
    },
    release: () => {
      isReleased = true;
      letGo();
    },
  };
}

/** Lets the picture stand whole in its room. */
function dressImage(image: HTMLImageElement, name: string, objectPosition: string): void {
  Object.assign(image.style, {
    ...{ position: "absolute", inset: "0", width: "100%", height: "100%" },
    ...{ objectFit: "contain", objectPosition },
  });
  image.alt = name;
  image.draggable = false;
}

const sizeOf = ({ naturalWidth, naturalHeight }: HTMLImageElement): Size => ({
  width: naturalWidth,
  height: naturalHeight,
});

/** Makes an image that stands there in the next frame, or nothing when the bytes are none. */
async function decode({ bytes, mediaType }: Picture): Promise<HTMLImageElement | undefined> {
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([bytes], { type: mediaType }));
  try {
    await image.decode();
    return image;
  } catch (cause) {
    URL.revokeObjectURL(image.src);
    console.warn("A page of a book is not drawn, because its picture is damaged.", cause);
    return undefined;
  }
}
