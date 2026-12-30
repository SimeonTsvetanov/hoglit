// Makes of any picture one that every reader shows: a plain JPEG, no larger than the screen. Why it is needed, reader by reader:
// docs/adr/004-how-a-book-is-converted.md.
import type { Bytes, Picture } from "@app/core/contracts";
import { fitInto, type PictureRules, type Size } from "@app/core/convert";
import { findPictureType } from "@app/engines/books";
import { readJpegForm } from "./jpeg-form.ts";

/** A picture of the new book. */
export interface RepairedPicture extends Picture {
  readonly size: Size;
  /** Whether it was drawn anew. */
  readonly isChanged: boolean;
}

const JPEG = "image/jpeg";
/** A drawing without a size of its own gets this many points across. */
const DRAWN_WIDTH = 1200;

/**
 * Repairs one picture.
 *
 * @returns The picture as it was, when it is a plain JPEG that fits. `undefined` when no browser can show it, so that no reader could.
 */
export async function repairPicture(
  { bytes }: Picture,
  rules: PictureRules,
): Promise<RepairedPicture | undefined> {
  const type = findPictureType(bytes);
  if (type === undefined) return undefined;
  const form = type === JPEG ? readJpegForm(bytes) : undefined;
  if (form?.isPlain === true && !form.isTurned && !rules.isGrey) {
    const fitted = fitInto(form, rules.box);
    if (fitted.width === form.width && fitted.height === form.height) {
      return { bytes, mediaType: JPEG, size: fitted, isChanged: false };
    }
  }
  const drawn = await loadDrawing(bytes, type);
  return drawn && drawAnew(drawn, rules);
}

/** What a canvas can draw, with its size. */
interface Drawable {
  readonly source: ImageBitmap | HTMLImageElement;
  readonly width: number;
  readonly height: number;
  readonly release: () => void;
}

async function loadDrawing(bytes: Bytes, type: string): Promise<Drawable | undefined> {
  const blob = new Blob([bytes], { type });
  if (type === "image/svg+xml") return loadVector(blob);
  try {
    // The browser turns it as the camera says.
    const source = await createImageBitmap(blob, { imageOrientation: "from-image" });
    const { width, height } = source;
    return {
      source,
      width,
      height,
      release: () => {
        source.close();
      },
    };
  } catch {
    return undefined; // because a damaged picture is no reason to lose the book
  }
}

/** No browser makes a bitmap out of a drawing directly, so an element of the page loads it. */
async function loadVector(blob: Blob): Promise<Drawable | undefined> {
  const address = URL.createObjectURL(blob);
  const source = new Image();
  source.src = address;
  const release = (): void => {
    URL.revokeObjectURL(address);
  };
  try {
    await source.decode();
  } catch {
    release();
    return undefined;
  }
  const [width, height] = [source.naturalWidth || DRAWN_WIDTH, source.naturalHeight || DRAWN_WIDTH];
  return { source, width, height, release };
}

async function drawAnew(
  { source, width, height, release }: Drawable,
  { box, isGrey, quality }: PictureRules,
): Promise<RepairedPicture | undefined> {
  try {
    const size = fitInto({ width, height }, box);
    const canvas = new OffscreenCanvas(size.width, size.height);
    const context = canvas.getContext("2d");
    if (context === null) return undefined;
    // A JPEG has no holes: what one can look through would become black.
    context.fillStyle = "white";
    context.fillRect(0, 0, size.width, size.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, size.width, size.height);
    if (isGrey) {
      // Takes the colour away and leaves the light. The filter of a canvas would do it too, but Safari has none.
      context.globalCompositeOperation = "saturation";
      context.fillStyle = "black";
      context.fillRect(0, 0, size.width, size.height);
    }
    const blob = await canvas.convertToBlob({ type: JPEG, quality });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { bytes, mediaType: JPEG, size, isChanged: true };
  } finally {
    release();
  }
}
