// The pictures of the chapter that is shown. A browser draws a picture only from an address, so each gets one that leads into
// memory (`blob:`), and that memory is given back when the chapter closes.
import type { Publication } from "@app/core/contracts";

/** Draws the pictures of one chapter, until they are released. */
export interface PictureAddresses {
  /** Draws them one after another, so that at most one is on its way. A picture that cannot be read leaves its `alt` text. */
  readonly draw: (elements: readonly Element[]) => Promise<void>;
  /** Gives the memory back. What is still on its way is not drawn any more. */
  readonly release: () => void;
}

/** Creates the addresses for the pictures of one chapter. */
export function createPictureAddresses({
  loadPicture,
}: Pick<Publication, "loadPicture">): PictureAddresses {
  /** By the name of the picture: a chapter often shows the same one many times. `undefined` for one that cannot be read. */
  const addresses = new Map<string, string | undefined>();
  let isReleased = false;

  /** Reads one picture and gives it an address, unless that was done or tried before. */
  const makeAddress = async (name: string): Promise<void> => {
    if (addresses.has(name)) return;
    const picture = await loadPicture(name);
    if (isReleased) return;
    if (!picture.ok) {
      const { code, cause } = picture.error;
      throw new Error(`It cannot be read: ${code}.`, { cause });
    }
    const { bytes, mediaType } = picture.value;
    if (!mediaType.startsWith("image/")) throw new Error(`"${mediaType}" is no type of a picture.`);
    addresses.set(name, URL.createObjectURL(new Blob([bytes], { type: mediaType })));
  };

  const draw = async (elements: readonly Element[]): Promise<void> => {
    for (const element of elements) {
      const name = element.getAttribute("data-picture") ?? "";
      try {
        await makeAddress(name);
      } catch (error: unknown) {
        if (isReleased) return;
        addresses.set(name, undefined);
        // Not told to the reader: he sees the text that stands in for the picture, and the book goes on.
        console.warn(`Picture "${name}" of a book is not drawn.`, error);
      }
      if (isReleased) return;
      const address = addresses.get(name);
      if (address !== undefined) {
        // `img` stands in the text, `image` in a drawing.
        element.setAttribute(element.localName === "img" ? "src" : "href", address);
      }
    }
  };

  const release = (): void => {
    isReleased = true;
    for (const address of addresses.values()) {
      if (address !== undefined) URL.revokeObjectURL(address);
    }
    addresses.clear();
  };

  return { draw, release };
}
