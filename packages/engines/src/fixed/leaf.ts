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
  /** Returns how large the picture itself is, or nothing while none is there. */
  readonly picture: () => Size | undefined;
  /** Gives the memory of the picture back. */
  readonly release: () => void;
}

/** Where a leaf stands on its sheet, in the words of CSS. */
export type LeafPlace = Pick<CSSStyleDeclaration, "width" | "left" | "objectPosition">;

const DONE: Result<void> = { ok: true, value: undefined };

/** Then the page is broken, and not the way to its file: the others can be read. */
const DAMAGE: ReadonlySet<string> = new Set(["READER_FILE_DAMAGED", "READER_FILE_TOO_LARGE"]);

/** From this share on nobody sees that a picture is smaller than its place. Rounded sizes are never the same. */
const NEARLY = 0.98;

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
  /** So wide it can be seen and is sharp. While it is being drawn, so wide as it was asked for. */
  let sharpFor = 0;
  /** The last work, which may still be going on: whoever asks for the same waits for it. */
  let drawing = Promise.resolve(DONE);
  let isReleased = false;
  const isGone = (): boolean => isReleased;
  const letGo = (): void => {
    if (image !== undefined) URL.revokeObjectURL(image.src);
  };
  const show = (next: HTMLImageElement, room: PageRoom): void => {
    dressImage(next, name, objectPosition);
    element.replaceChildren(next);
    letGo();
    image = next;
    sharpFor = widestFor(next, room);
  };
  const drawFor = async (wanted: number, room: PageRoom): Promise<Result<void>> => {
    const before = sharpFor;
    sharpFor = wanted;
    const drawn = await draw(page, room);
    if (isGone()) return DONE;
    if (!drawn.ok && !DAMAGE.has(drawn.error.code)) {
      sharpFor = before;
      return drawn;
    }
    const next = drawn.ok ? await decode(drawn.value) : undefined;
    // A smaller one can take longer than the larger one that was asked for after it.
    const isLate = isGone() || (next?.naturalWidth ?? 0) < (image?.naturalWidth ?? 0);
    if (next !== undefined && isLate) URL.revokeObjectURL(next.src);
    else if (next !== undefined) show(next, room);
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
      if (wanted > sharpFor) drawing = drawFor(wanted, room);
      return drawing;
    },
    picture: () => image && sizeOf(image),
    release: () => {
      isReleased = true;
      letGo();
    },
  };
}

/** Returns how wide a picture can be seen that was drawn for a room. One that came smaller than its room is all there is. */
function widestFor(image: HTMLImageElement, room: PageRoom): number {
  const isAll = image.naturalWidth < fitInto(room, sizeOf(image)).width * NEARLY;
  return isAll ? Number.POSITIVE_INFINITY : image.naturalWidth / NEARLY;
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
