// The way from a stored setting to the letters of a page, whether the font is ours or the reader's.
import type { ModuleContext, PageFont, Result } from "@app/core/contracts";
import { findOwnFont, loadOwnFonts, openOwnFont } from "./own-fonts.ts";
import { fetchFont, isOurFont, readingFontFor } from "./reading-fonts.ts";

/** Reads the list of the reader's own fonts, when the setting needs it. */
export const prepareFont = async (
  context: ModuleContext,
  stored: string | undefined,
): Promise<void> => {
  if (stored !== undefined && !isOurFont(stored)) await loadOwnFonts(context);
};

/** Brings the font of a stored setting. One that nobody has any more gives way to the usual one. */
export async function bringFont(
  context: ModuleContext,
  stored: string | undefined,
): Promise<Result<PageFont>> {
  await prepareFont(context, stored);
  const own = findOwnFont(stored);
  return own === undefined ? fetchFont(readingFontFor(stored)) : openOwnFont(context, own);
}
