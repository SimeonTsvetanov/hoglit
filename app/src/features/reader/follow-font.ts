// The font of the pages while a book is open: that of the device until the chosen one is here.
import type { ModuleContext, PageFont } from "@app/core/contracts";
import { bringFont, prepareFont } from "./bring-font.ts";
import { followOwnFonts } from "./own-fonts.ts";
import { DEVICE_FONT } from "./reading-fonts.ts";

/**
 * How long a book waits for its font before it shows its first page, in milliseconds. Ours: a font that the device has is here
 * long before, and one that comes from the network for the first time must not keep the reader from the text.
 */
const PATIENCE_MS = 300;

/** Holds the font for the pages of one book. */
export interface FollowedFont {
  /** The last one that has come. */
  readonly now: () => PageFont;
  /** Asks for the font that is chosen now. */
  readonly follow: () => void;
  /** The same for the first page: resolves after a moment also when the font is still on its way. */
  readonly begin: () => Promise<unknown>;
  /** Asks for no font any more. */
  readonly end: () => void;
}

/** Whose font it is, and who hears of it. */
interface FollowOptions {
  /** Returns the stored setting of now. */
  readonly chosen: () => string | undefined;
  /** Another font than the last one has come. */
  readonly onOther: () => void;
}

/**
 * Brings the chosen font for the pages of one book. Until it has come they have that of the device. It also hears when the
 * reader takes one of his own away, and when he brings it back.
 */
export function followFont(
  context: ModuleContext,
  { chosen, onOther }: FollowOptions,
): FollowedFont {
  let now = DEVICE_FONT;
  let asked = 0;
  const follow = async (): Promise<void> => {
    asked += 1;
    const mine = asked;
    const wanted = await bringFont(context, chosen());
    // The usual one is better than none, when the file of the chosen one has gone.
    const isBare = !wanted.ok && now === DEVICE_FONT;
    const font = isBare ? await bringFont(context, undefined) : wanted;
    // One that did not come changes nothing. The sheet "Text" says so to whoever has chosen it. And only the last call counts:
    // another choice may have been made meanwhile.
    if (!font.ok || font.value === now || mine !== asked) return;
    now = font.value;
    onOther();
  };
  const stopFollowing = followOwnFonts(() => void follow());
  return {
    now: () => now,
    follow: () => void follow(),
    begin: () =>
      Promise.race([
        // The list first: when it comes, whoever follows it asks for the font too, and only the last call counts.
        prepareFont(context, chosen()).then(follow),
        new Promise((go) => setTimeout(go, PATIENCE_MS)),
      ]),
    end: () => {
      asked += 1; // one that is still on its way comes too late
      stopFollowing();
    },
  };
}
