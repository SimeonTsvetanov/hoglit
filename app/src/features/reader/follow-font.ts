// The font of the pages while a book is open: that of the device until the chosen one is here.
import type { PageFont } from "@app/core/contracts";
import { DEVICE_FONT, fetchFont, readingFontFor } from "./reading-fonts.ts";

/**
 * How long a book waits for its font before it shows its first page, in milliseconds. Ours: a font that the device has is here
 * long before, and one that comes from the network for the first time must not keep the reader from the text.
 */
const PATIENCE_MS = 300;

/** Holds the font for the pages of one book. */
export interface FollowedFont {
  /** The last one that has come. */
  readonly now: () => PageFont;
  /** Asks for the font that is chosen now. Resolves to whether the pages have to change: it has come, and is another one. */
  readonly follow: () => Promise<boolean>;
  /** The same for the first page: resolves after a moment also when the font is still on its way. */
  readonly begin: () => Promise<unknown>;
}

/**
 * Brings the chosen font for the pages of one book. Until it has come they have that of the device.
 *
 * @param chosen - Returns the stored setting of now.
 */
export function followFont(chosen: () => string | undefined): FollowedFont {
  let now = DEVICE_FONT;
  const follow = async (): Promise<boolean> => {
    const wanted = readingFontFor(chosen());
    const font = await fetchFont(wanted);
    // One that did not come changes nothing. The sheet "Text" says so to whoever has chosen it.
    if (!font.ok || font.value === now || readingFontFor(chosen()) !== wanted) return false;
    now = font.value;
    return true;
  };
  return {
    now: () => now,
    follow,
    begin: () => Promise.race([follow(), new Promise((go) => setTimeout(go, PATIENCE_MS))]),
  };
}
