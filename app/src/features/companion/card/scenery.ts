// What stands behind the ship on the picture for sharing, and the water in which it lies.
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { lightOf, type RoomLight } from "../room/room-light.ts";

/** Four to five, as large as the networks show a picture that stands upright. */
export const CARD = { width: 1080, height: 1350 } as const;

/** The light of a picture of the day, at noon. */
export const DAY = lightOf({ darkness: 0, sun: { height: 40, sinceNoon: 0 } });
/** And that of the night. */
export const NIGHT = lightOf({ darkness: 1, sun: { height: -30, sinceNoon: 180 } });

/** The sun or the moon, behind the sails. */
const DISC = { x: 640, y: 560, radius: 250 };
/** Where the stars of the night are, and how large: by hand, so that none stands behind a letter. */
const STARS = [
  [92, 118, 4],
  [208, 402, 3],
  [66, 560, 5],
  [330, 512, 3],
  [968, 96, 5],
  [1010, 380, 4],
  [880, 300, 3],
  [150, 690, 3],
  [1002, 640, 3],
  [420, 380, 4],
] as const;

/**
 * Paints the sky from edge to edge, with its light.
 *
 * @param disc - Where the sun or the moon stands. Without it, behind the sails of the ship.
 */
export function paintSky(
  brush: CanvasRenderingContext2D,
  { sky: [upper, lower], inSky, darkness }: Pick<RoomLight, "sky" | "inSky" | "darkness">,
  disc = DISC,
): void {
  const sky = brush.createLinearGradient(0, 0, 0, CARD.height * 0.75);
  sky.addColorStop(0, upper);
  sky.addColorStop(1, lower);
  brush.fillStyle = sky;
  brush.fillRect(0, 0, CARD.width, CARD.height);
  brush.save();
  brush.fillStyle = inSky;
  brush.globalAlpha = darkness > 0.5 ? 0.16 : 0.5;
  drawDisc(brush, disc.x, disc.y, disc.radius);
  brush.globalAlpha = darkness;
  brush.fillStyle = ROOM_COLOURS.goldLight;
  for (const [x, y, radius] of STARS) drawDisc(brush, x, y, radius);
  brush.restore();
}

/** Fills a circle with the colour of the brush. */
export function drawDisc(
  brush: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): void {
  brush.beginPath();
  brush.arc(x, y, radius, 0, 2 * Math.PI);
  brush.fill();
}

/** One line of waves with all the water below it. */
interface Waves {
  readonly y: number;
  readonly high: number;
  /** How long one wave is. */
  readonly wave: number;
  readonly colour: string;
  readonly strength: number;
}

/** Paints it from edge to edge. */
export function paintWaves(
  brush: CanvasRenderingContext2D,
  { y, high, wave, colour, strength }: Waves,
): void {
  brush.save();
  brush.globalAlpha = strength;
  brush.fillStyle = colour;
  brush.beginPath();
  brush.moveTo(-wave / 2, y);
  for (let x = -wave / 2; x < CARD.width + wave; x += wave) {
    brush.quadraticCurveTo(x + wave / 4, y - 2 * high, x + wave / 2, y);
    brush.quadraticCurveTo(x + (3 * wave) / 4, y + 2 * high, x + wave, y);
  }
  brush.lineTo(CARD.width + 2 * wave, CARD.height);
  brush.lineTo(-wave, CARD.height);
  brush.fill();
  brush.restore();
}
