// Lays the layers of a page on each other: the paper, and on it the letters in their colours.
import type { PageRoom } from "@app/core/contracts";
import type { Letters } from "../letters/read-letters.ts";
import { MOST_POINTS_OF_PICTURE } from "../limits.ts";
import type { Size } from "../waves/undo-waves.ts";
import { WavePicture } from "../waves/wave-picture.ts";
import type { Colours } from "./colours.ts";
import { colourInk, shareInk } from "./lay-ink.ts";
import type { Layers } from "./read-page.ts";
import { type Grid, resize } from "./resize.ts";
import { turnPicture } from "./turn-picture.ts";

/** A picture in the page is so many times smaller than it at the most. */
const MOST_TIMES_SMALLER = 12;

/** Draws a page so large that it fills the room, whole. Never larger than it was scanned: the screen can do that itself. */
export function drawPage(layers: Layers, room: PageRoom): Colours {
  const { size, turn, letters, paper, ink } = layers;
  const isTurned = turn === "left" || turn === "right";
  const shown = fit(size, isTurned ? { width: room.height, height: room.width } : room);
  const picture = paper === undefined ? makePaper(shown) : paintPicture(paper, size, shown);
  if (letters !== undefined) {
    const shares = shareInk(letters, size, shown);
    layInk(picture.points, shares, paintInk(ink, letters, size, shown));
  }
  return turnPicture(picture, turn);
}

function fit({ width, height }: Size, room: PageRoom): Size {
  const most = Math.sqrt(MOST_POINTS_OF_PICTURE / (width * height));
  const scale = Math.min(1, most, room.width / width, room.height / height);
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  };
}

function makePaper({ width, height }: Size): Colours {
  return { width, height, points: new Uint8ClampedArray(width * height * 3).fill(255) };
}

/** Returns the colour of the ink for each point, or `undefined` when all of it is black. */
function paintInk(
  ink: Layers["ink"],
  letters: Letters,
  page: Size,
  shown: Size,
): Uint8ClampedArray | undefined {
  if (ink === undefined) return undefined;
  if (ink instanceof WavePicture) return paintPicture(ink, page, shown).points;
  return colourInk(letters, ink, page, shown);
}

/** Paints a picture that covers the page, and was packed smaller than it. */
function paintPicture(picture: WavePicture, page: Size, shown: Size): Colours {
  const across = page.width / timesSmaller(page.width, picture.size.width) / shown.width;
  const up = page.height / timesSmaller(page.height, picture.size.height) / shown.height;
  let every = 1;
  while (every < 16 && every * 2 <= Math.min(across, up)) every *= 2;
  const painted = picture.paint(every);
  if (every === 1 && across === 1 && up === 1) return painted;
  // The points that are left stand where they stood: the first one in the corner.
  const grid = (step: number): Grid => ({ step: step / every, edge: 0.5 / every });
  return resize(painted, shown, { across: grid(across), up: grid(up) });
}

/** A whole number of points of the page lies under each point of the picture, and only its last one can be cut. */
function timesSmaller(page: number, picture: number): number {
  for (let times = 1; times <= MOST_TIMES_SMALLER; times += 1) {
    if (Math.ceil(page / times) === picture) return times;
  }
  return page / picture;
}

function layInk(
  paper: Uint8ClampedArray,
  shares: Uint8Array,
  colours: Uint8ClampedArray | undefined,
): void {
  for (let point = 0, at = 0; point < shares.length; point += 1, at += 3) {
    const share = (shares[point] ?? 0) / 255;
    if (share === 0) continue;
    for (let part = at; part < at + 3; part += 1) {
      paper[part] = (paper[part] ?? 0) * (1 - share) + (colours?.[part] ?? 0) * share;
    }
  }
}
