// The cover of a recording: always a plain JPEG of a size that a car and an old player show too, and drawn when there is none.
import type { Picture, SoundBook } from "@app/core/contracts";
import type { PictureRules } from "@app/core/convert";
import { drawCover } from "../pictures/draw-cover.ts";
import { repairPicture } from "../pictures/repair-picture.ts";

/** The picture for the new file, and where it comes from. */
export interface MadeCover {
  readonly picture: Picture | undefined;
  readonly how: "kept" | "repaired" | "drawn" | "none";
}

const rulesFor = (side: number): PictureRules => ({
  box: { width: side, height: side },
  isGrey: false,
  quality: 0.85,
});
/** With a file for each chapter the cover is in every one of them, so it is smaller there. */
const RULES = { one: rulesFor(1400), many: rulesFor(600) };

/** Makes the cover for one file, or for each of many. */
export async function makeCover(
  { cover, title, authors }: SoundBook,
  files: keyof typeof RULES,
): Promise<MadeCover> {
  // Only a browser can draw.
  if (typeof OffscreenCanvas === "undefined") {
    return { picture: cover, how: cover === undefined ? "none" : "kept" };
  }
  const repaired = cover && (await repairPicture(cover, RULES[files]));
  if (repaired) return { picture: repaired, how: repaired.isChanged ? "repaired" : "kept" };
  const drawn = await drawCover({ title, authors }, RULES[files], "square");
  return { picture: drawn, how: drawn === undefined ? "none" : "drawn" };
}
