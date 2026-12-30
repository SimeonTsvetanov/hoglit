// The hedgehog in its boat as one finished picture, for places that cannot draw it themselves: the home screen of a phone.
import { ON_THE_LARGER_SHEET } from "../ui/hedgehog.tsx";
import { BOAT, drawingOf, headOf } from "../drawing.ts";
import { drawingOfClothes } from "../wardrobe/drawn-clothes.ts";
import { type Chosen, wornBy, type WornCode } from "../wardrobe/worn.ts";
import { openDrawing, openPicture, toFile } from "./canvas.ts";
import type { Age, Mood } from "@app/core/companion";

/** Who is drawn. */
export interface Portrayed {
  readonly age: Age;
  readonly mood: Mood;
  readonly chosen: Chosen;
}

/** The sheet of the boat: 434 wide, and 400 high, so that a tall hat has room (ui/hedgehog-scene.css). */
const SHEET = { width: 434, height: 400 };
const BOAT_HEIGHT = 382;
/** The sheet of the hedgehog, and where it sits in the boat. */
const FIGURE = { width: 304, height: 376 };
const SEAT = { x: 0.18 * SHEET.width, y: 0.0075 * SHEET.height, width: 0.7 * SHEET.width };
/** A tall hat reaches over its sheet by so much. */
const ABOVE = 60;

/** Draws it so many pixels wide, on nothing. */
export async function drawPortrait(who: Portrayed, width: number): Promise<Blob> {
  const [boat, figure, clothes] = await Promise.all([
    openPicture(BOAT),
    openPicture(drawingOf(who.age, who.mood)),
    openClothes(who),
  ]);
  const canvas = document.createElement("canvas");
  const scale = width / SHEET.width;
  canvas.width = width;
  canvas.height = Math.round((SHEET.height + ABOVE) * scale);
  const brush = canvas.getContext("2d");
  if (brush === null) throw new Error("This browser gives no canvas to draw the hedgehog on.");
  brush.scale(scale, scale);
  brush.translate(0, ABOVE);
  brush.drawImage(boat, 0, SHEET.height - BOAT_HEIGHT, SHEET.width, BOAT_HEIGHT);
  brush.translate(SEAT.x, SEAT.y);
  brush.scale(SEAT.width / FIGURE.width, SEAT.width / FIGURE.width);
  brush.drawImage(figure, 0, 0, FIGURE.width, FIGURE.height);
  brush.drawImage(clothes, 0, -ABOVE, FIGURE.width, FIGURE.height + ABOVE);
  return toFile(canvas, "image/png");
}

/** Makes one picture of all that it wears: a picture may not fetch others, so the clothes are laid into it. */
async function openClothes({ age, mood, chosen }: Portrayed): Promise<HTMLImageElement> {
  const worn = await Promise.all(wornBy(age, chosen).map(cutOut));
  const size = `width="${String(FIGURE.width)}" height="${String(FIGURE.height + ABOVE)}"`;
  const box = `viewBox="0 ${String(-ABOVE)} ${String(FIGURE.width)} ${String(FIGURE.height + ABOVE)}"`;
  const drawing =
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} ${box}><g transform="${ON_THE_LARGER_SHEET}">` +
    `<g transform="${headOf(age, mood)}">${worn.join("")}</g></g></svg>`;
  return openDrawing(drawing);
}

/** Returns one piece of clothing out of the file in which it is drawn. */
async function cutOut(code: WornCode): Promise<string> {
  const [file = ""] = drawingOfClothes(code).split("#");
  const text = await (await fetch(file)).text();
  const piece = new DOMParser().parseFromString(text, "image/svg+xml").getElementById(code);
  return piece === null ? "" : new XMLSerializer().serializeToString(piece);
}
