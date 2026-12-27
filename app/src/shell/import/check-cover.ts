// Which pictures the shelf can show without harm to the device.
import { measurePicture, type Picture } from "@app/core/contracts";

/** The points of the largest cover that is shown, about 5000 by 5000: the browser takes four bytes for each. */
const MOST_COVER_POINTS = 25_000_000;

/**
 * Returns a picture that can be a cover, with the type that its bytes have, or nothing. The shelf is the first screen: a cover
 * that takes all the memory would end the app at every start, and nobody could reach the book to remove it. So a drawing (SVG)
 * is none: a thousand letters of it can be work without end. Every way onto the shelf has to ask this, a backup too.
 */
export function checkCover({ bytes }: Picture): Picture | undefined {
  const size = measurePicture(bytes);
  if (size === undefined || size.width * size.height > MOST_COVER_POINTS) return undefined;
  return { bytes, mediaType: size.mediaType };
}
