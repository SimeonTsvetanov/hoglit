// The words on the picture for sharing, in the letters of the app.
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { CARD } from "./scenery.ts";

/** The words, from the largest to the smallest. */
export interface CardTexts {
  readonly name: string;
  readonly level: string;
  readonly motto: string;
  /** Where one finds the app. */
  readonly address: string;
}

const MIDDLE = CARD.width / 2;
/** So much stays free on each side. */
const EDGE = 70;

/** A canvas does not wait for a font, so all of its letters are asked for first. Returns the name of the font. */
export async function loadFont(texts: CardTexts): Promise<string> {
  const family = getComputedStyle(document.body).fontFamily;
  const letters = Object.values(texts).join("");
  await Promise.all(
    [800, 600].map((weight) => document.fonts.load(`${String(weight)} 40px ${family}`, letters)),
  );
  return family;
}

/** Writes them: the name and the level into the sky, the rest onto the water in front. */
export function writeTexts(
  brush: CanvasRenderingContext2D,
  { isNight, texts }: { readonly isNight: boolean; readonly texts: CardTexts },
  family: string,
): void {
  const write = (text: string, at: Line): void => {
    writeLine(brush, text, at, family);
  };
  const ink = isNight ? ROOM_COLOURS.paper : ROOM_COLOURS.ink;
  write(texts.name, { y: 172, size: 128, weight: 800, colour: ink });
  write(texts.level, { y: 246, size: 52, weight: 600, colour: ink });
  write(texts.motto, { y: 1240, size: 46, weight: 800, colour: ROOM_COLOURS.paper });
  write(texts.address, { y: 1300, size: 36, weight: 600, colour: ROOM_COLOURS.gold });
}

interface Line {
  /** Where its letters stand. */
  readonly y: number;
  readonly size: number;
  readonly weight: number;
  readonly colour: string;
}

/** Writes one line in the middle. A long one gets smaller letters, so that nothing of a name is cut off. */
function writeLine(
  brush: CanvasRenderingContext2D,
  text: string,
  { y, size, weight, colour }: Line,
  family: string,
): void {
  const fontOf = (pixels: number): string => `${String(weight)} ${String(pixels)}px ${family}`;
  brush.font = fontOf(size);
  const { width } = brush.measureText(text);
  brush.font = fontOf(Math.floor(size * Math.min(1, (CARD.width - 2 * EDGE) / width)));
  brush.fillStyle = colour;
  brush.textAlign = "center";
  brush.fillText(text, MIDDLE, y);
}
