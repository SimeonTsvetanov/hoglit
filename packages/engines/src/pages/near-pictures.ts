// The pictures of a piece. One whose size the book gives has its room from the first layout on; another is one pixel until
// it arrives, and moves what stands behind it. Only those near the reader are unpacked: a chapter can have hundreds, and
// the text would wait for them all (docs/adr/002-how-a-page-of-a-book-is-shown.md, point 4).
import type { Publication } from "@app/core/contracts";
import { createPictureAddresses } from "./picture-addresses.ts";

/** What the pictures have to know of the pages. */
export interface PicturePages {
  /** The page that is shown. */
  readonly page: () => number;
  /** Returns the page on which an element begins, or nothing when it is not drawn at all. */
  readonly pageOf: (element: Element) => number | undefined;
}

/** The pictures of the piece that is shown. */
export interface NearPictures {
  /** Draws what is near the page that is shown now. To be called again after each turn. */
  readonly draw: () => void;
  /** Returns the elements whose picture is there. */
  readonly drawn: () => readonly Element[];
  /** Gives their memory back. */
  readonly release: () => void;
}

/**
 * Keeps room for pictures, before the text around them is laid out.
 *
 * @param elements - The elements with a picture, in the order of the text.
 * @param onDrawn - Called when another picture is there, with the room that it takes.
 */
export function createNearPictures(
  publication: Pick<Publication, "loadPicture">,
  elements: readonly Element[],
  pages: PicturePages,
  onDrawn: () => void = () => undefined,
): NearPictures {
  const addresses = createPictureAddresses(publication);
  const placeholders = createPlaceholders();
  const waiting = new Set(elements);
  const drawn = new Set<Element>();
  const hasKnownSize = new Set(elements.filter((element) => keepRoom(element, placeholders)));

  /**
   * Lists what is near, in the order in which he will see it. A picture on the page before him is drawn only when its size is
   * known: another one would push the text that he reads.
   */
  const listNear = (): Element[] => {
    const page = pages.page();
    const found = [...waiting].map((element) => ({ element, on: pages.pageOf(element) }));
    const listOn = (wanted: number) =>
      found.filter(({ on }) => on === wanted).map(({ element }) => element);
    const before = listOn(page - 1).filter((element) => hasKnownSize.has(element));
    return [...listOn(page), ...listOn(page + 1), ...before];
  };

  const drawOne = async (element: Element): Promise<void> => {
    waiting.delete(element);
    const placeholder = element.getAttribute("src");
    await addresses.draw(element);
    if (element.localName !== "img") {
      drawn.add(element);
      onDrawn();
    } else if (element.getAttribute("src") === placeholder) {
      element.removeAttribute("src"); // It could not be read. Without any address its `alt` text stands there.
    } else {
      void tellDrawn(element as HTMLImageElement); // because of its name
    }
  };
  /** Not waited for: the next picture is read meanwhile. No event tells it in Safari, whose locked frame is deaf. */
  const tellDrawn = async (picture: HTMLImageElement): Promise<void> => {
    try {
      await picture.decode();
    } catch {
      return; // the browser cannot draw it, or the piece is gone
    }
    drawn.add(picture);
    onDrawn();
  };

  /** What is drawn next, one after another. A turn puts another list in its place. */
  let queue: Element[] = [];
  let isDrawing = false;
  const drawQueue = async (): Promise<void> => {
    isDrawing = true;
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await drawOne(next);
    isDrawing = false;
  };
  const draw = (): void => {
    queue = listNear();
    if (!isDrawing) void drawQueue();
  };
  const release = (): void => {
    queue = [];
    addresses.release();
    placeholders.release();
  };
  return { draw, drawn: () => [...drawn], release };
}

/** Pictures of any size on which nothing is to be seen. */
interface Placeholders {
  /** Returns the address of one that is so many pixels wide and high. */
  readonly addressOf: (width: number, height: number) => string;
  readonly release: () => void;
}

function createPlaceholders(): Placeholders {
  /** By the drawing itself, because most pictures of a book have one of a few sizes. */
  const addresses = new Map<string, string>();
  return {
    addressOf: (width, height) => {
      const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"/>`;
      const address =
        addresses.get(drawing) ??
        URL.createObjectURL(new Blob([drawing], { type: "image/svg+xml" }));
      addresses.set(drawing, address);
      return address;
    },
    release: () => {
      for (const address of addresses.values()) URL.revokeObjectURL(address);
      addresses.clear();
    },
  };
}

/**
 * Gives a picture its room, before it is there. Until then it shows a placeholder: an `img` without any address would be
 * drawn as its `alt` text.
 *
 * @returns Whether the book gives its size. Then that is all the room it will ever take, but for one case: the file has
 * another size than the attributes say, and the styles of the book take no notice of them (`width: auto; height: auto`).
 */
function keepRoom(element: Element, { addressOf }: Placeholders): boolean {
  // An `image` stands in a drawing, which has a size of its own.
  if (element.localName !== "img") return true;
  const picture = element as HTMLImageElement; // because of its name; `instanceof` knows only the classes of our own window
  picture.decoding = "async"; // the page does not wait for it
  // What the book says in the attributes. Not a number, such as "50%": the shape of the picture is not known.
  const width = Number(picture.getAttribute("width"));
  const height = Number(picture.getAttribute("height"));
  const isKnown = width > 0 && height > 0;
  // The styles of the book can take no notice of the attributes (`width: auto`), so the placeholder is as large itself.
  picture.src = isKnown ? addressOf(width, height) : addressOf(1, 1);
  if (isKnown) picture.style.aspectRatio = `${String(width)} / ${String(height)}`;
  return isKnown;
}
