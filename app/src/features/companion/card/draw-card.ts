// The picture that a reader can share: the hedgehog in its boat before its ship, with its name and its level. Nothing on it tells
// what was read.
import { type ShipStage, stageOf } from "@app/core/companion";
import { openPicture, toFile } from "../portrait/canvas.ts";
import { drawPortrait, type Portrayed } from "../portrait/draw-portrait.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { lightOf } from "../room/room-light.ts";
import { openShip } from "../ship/ship-picture.ts";
import { CARD, paintSky, paintWaves } from "./scenery.ts";
import { type CardTexts, loadFont, writeTexts } from "./write-texts.ts";

/** What is on it. */
export interface Card extends Portrayed {
  readonly level: number;
  /** At night the picture is one of the night. */
  readonly isNight: boolean;
  readonly texts: CardTexts;
}

/** Where the water begins, and where the front waves with the words stand. */
const WATER = 990;
const FRONT = 1130;

/** How large each ship is drawn, and where its middle is: the small ones are nearer. The top of each mast stays below the words. */
const SHOWN: Readonly<Record<ShipStage, { readonly scale: number; readonly x: number }>> = {
  1: { scale: 2.5, x: 660 },
  2: { scale: 1.4, x: 680 },
  3: { scale: 1.2, x: 690 },
  4: { scale: 1.08, x: 690 },
  5: { scale: 1.05, x: 690 },
};
const BOAT = { width: 470, left: 20, sinks: 30 };

const DAY = lightOf({ darkness: 0, sun: { height: 40, sinceNoon: 0 } });
const NIGHT = lightOf({ darkness: 1, sun: { height: -30, sinceNoon: 180 } });

/** Draws it. */
export async function drawCard(card: Card): Promise<Blob> {
  const [drawShip, boat, family] = await Promise.all([
    openShip({ level: card.level, water: WATER, ...SHOWN[stageOf(card.level)] }),
    openPortrait(card),
    loadFont(card.texts),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const brush = canvas.getContext("2d");
  if (brush === null) throw new Error("This browser gives no canvas to draw the picture on.");
  const light = card.isNight ? NIGHT : DAY;
  paintSky(brush, light);
  paintWaves(brush, { y: WATER - 24, high: 10, wave: 180, colour: light.sea, strength: 0.45 });
  drawShip(brush);
  paintWaves(brush, { y: WATER, high: 16, wave: 216, colour: light.sea, strength: 1 });
  const high = (boat.height / boat.width) * BOAT.width;
  brush.drawImage(boat, BOAT.left, FRONT + BOAT.sinks - high, BOAT.width, high);
  paintWaves(brush, { y: FRONT, high: 18, wave: 270, colour: ROOM_COLOURS.ink, strength: 1 });
  writeTexts(brush, card, family);
  return toFile(canvas, "image/jpeg");
}

async function openPortrait(who: Portrayed): Promise<HTMLImageElement> {
  const address = URL.createObjectURL(await drawPortrait(who, BOAT.width));
  try {
    return await openPicture(address);
  } finally {
    URL.revokeObjectURL(address);
  }
}
