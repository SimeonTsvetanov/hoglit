// The hedgehog in its boat, ready to be drawn into a picture.
import { openPicture } from "../portrait/canvas.ts";
import { drawPortrait, type Portrayed } from "../portrait/draw-portrait.ts";

/**
 * Draws it as wide as it will stand there, in its clothes and with its mood.
 *
 * @param width - In pixels of the picture.
 */
export async function openPortrait(who: Portrayed, width: number): Promise<HTMLImageElement> {
  const address = URL.createObjectURL(await drawPortrait(who, width));
  try {
    return await openPicture(address);
  } finally {
    URL.revokeObjectURL(address);
  }
}
