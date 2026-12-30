// The picture of a year with books: its numbers in the sky, its months as twelve lighthouses out of the sea, and the hedgehog
// before them in its boat. Nothing on it tells what was read.
import { toFile } from "../portrait/canvas.ts";
import type { Portrayed } from "../portrait/draw-portrait.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { openPortrait } from "./open-portrait.ts";
import { CARD, DAY, drawDisc, NIGHT, paintSky, paintWaves } from "./scenery.ts";
import { type Line, loadFont, writeLine } from "./write-texts.ts";

/** One number with what it counts. */
export interface Told {
  readonly number: string;
  readonly what: string;
}

/** What is on it. */
export interface YearCard extends Portrayed {
  /** At night the picture is one of the night. */
  readonly isNight: boolean;
  /** Above the year, such as "Hoggy and I in". */
  readonly who: string;
  readonly year: string;
  readonly told: readonly [Told, Told, Told];
  /** The seconds of each month, from January on, with its first letter. */
  readonly months: readonly { readonly letter: string; readonly seconds: number }[];
  readonly motto: string;
  /** Where one finds the app. */
  readonly address: string;
}

const WATER = 1010;
const FRONT = 1130;
const BOAT = { width: 400, left: 10, sinks: 28 };
/** The months stand beside the boat: where the first one is, how far apart they are, how wide and how high at the most. */
const TOWERS = { from: 452, apart: 50, wide: 34, high: 430, least: 34, foot: 1160 } as const;
/** The sun or the moon, behind the year. */
const DISC = { x: 540, y: 206, radius: 176 };
/** A lighthouse has a window when it is so high. */
const WINDOW = { from: 120, below: 40, radius: 6 } as const;
/** Where the three numbers stand. */
const NUMBERS = { at: [204, 540, 876], y: 452, below: 502, most: 310 } as const;

type Brush = CanvasRenderingContext2D;

/** Draws it. */
export async function drawYear(card: YearCard): Promise<Blob> {
  const { who, year, told, months, motto, address } = card;
  const letters = [
    who,
    year,
    motto,
    address,
    ...told.flatMap(({ number, what }) => [number, what]),
  ];
  const [boat, family] = await Promise.all([
    openPortrait(card, BOAT.width),
    loadFont([...letters, ...months.map(({ letter }) => letter)].join("")),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const brush = canvas.getContext("2d");
  if (brush === null) throw new Error("This browser gives no canvas to draw the picture on.");
  const light = card.isNight ? NIGHT : DAY;
  paintSky(brush, light, DISC);
  paintWaves(brush, { y: WATER, high: 12, wave: 180, colour: light.sea, strength: 1 });
  drawTowers(brush, card);
  const high = (boat.height / boat.width) * BOAT.width;
  brush.drawImage(boat, BOAT.left, FRONT + BOAT.sinks - high, BOAT.width, high);
  paintWaves(brush, { y: FRONT, high: 18, wave: 270, colour: ROOM_COLOURS.ink, strength: 1 });
  writeYear(card, (text, line) => {
    writeLine(brush, text, line, family);
  });
  return toFile(canvas, "image/jpeg");
}

const middleOf = (month: number): number => TOWERS.from + month * TOWERS.apart;

/** The months, each as high as its hours. The longest is lit, and one without a book is only water. */
function drawTowers(brush: Brush, { months, isNight }: YearCard): void {
  const longest = Math.max(1, ...months.map(({ seconds }) => seconds));
  const { wide, high, least, foot } = TOWERS;
  for (const [index, { seconds }] of months.entries()) {
    if (seconds === 0) continue;
    const tall = least + (seconds / longest) * (high - least) + (foot - FRONT);
    brush.fillStyle = towerColour(seconds === longest, isNight);
    brush.beginPath();
    brush.roundRect(middleOf(index) - wide / 2, foot - tall, wide, tall, [
      wide / 2,
      wide / 2,
      0,
      0,
    ]);
    brush.fill();
    if (tall < WINDOW.from) continue;
    brush.fillStyle = seconds === longest || isNight ? ROOM_COLOURS.ink : ROOM_COLOURS.gold;
    drawDisc(brush, middleOf(index), foot - tall + WINDOW.below, WINDOW.radius);
  }
}

function towerColour(isLongest: boolean, isNight: boolean): string {
  if (isLongest) return ROOM_COLOURS.gold;
  return isNight ? ROOM_COLOURS.paper : ROOM_COLOURS.ink;
}

/** Writes all its words. */
function writeYear(card: YearCard, write: (text: string, line: Line) => void): void {
  const ink = card.isNight ? ROOM_COLOURS.paper : ROOM_COLOURS.ink;
  write(card.who, { y: 122, size: 50, weight: 600, colour: ink });
  write(card.year, { y: 296, size: 200, weight: 800, colour: ink });
  for (const [index, { number, what }] of card.told.entries()) {
    const at = { x: NUMBERS.at[index] ?? 0, most: NUMBERS.most, colour: ink };
    write(number, { ...at, y: NUMBERS.y, size: 92, weight: 800 });
    write(what, { ...at, y: NUMBERS.below, size: 36, weight: 600 });
  }
  for (const [index, { letter }] of card.months.entries()) {
    const at = { x: middleOf(index), y: 1194, size: 28, weight: 600 };
    write(letter, { ...at, colour: ROOM_COLOURS.paper });
  }
  write(card.motto, { y: 1256, size: 44, weight: 800, colour: ROOM_COLOURS.paper });
  write(card.address, { y: 1310, size: 34, weight: 600, colour: ROOM_COLOURS.gold });
}
