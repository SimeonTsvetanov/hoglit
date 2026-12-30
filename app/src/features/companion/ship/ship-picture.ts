// The whole ship as one picture for a canvas: its hull, the open cabins with their light, and the doors that are still shut.
import { CABINS, type ShipStage, stageOf } from "@app/core/companion";
import { openDrawing } from "../portrait/canvas.ts";
import type { Box } from "../room/places.ts";
import ship from "./pictures/ship-boat.svg";
import { isInHull, SHIP_SHEET, tileOf, WATER_AT } from "./ship-map.ts";

/** Where a canvas has the ship. */
export interface ShipOnCanvas {
  readonly level: number;
  /** How many pixels a unit of its drawing gets. */
  readonly scale: number;
  /** Where its middle is, and how high the water stands. */
  readonly x: number;
  readonly water: number;
}

/** Opens the ship of a level, and returns what draws it: the water has to be there first. */
export async function openShip({
  level,
  scale,
  x,
  water,
}: ShipOnCanvas): Promise<(brush: CanvasRenderingContext2D) => void> {
  const picture = await openParts(level, scale);
  return (brush) => {
    brush.drawImage(
      picture,
      x + SHIP_SHEET.x * scale,
      water + (SHIP_SHEET.y - WATER_AT[stageOf(level)]) * scale,
      SHIP_SHEET.width * scale,
      SHIP_SHEET.height * scale,
    );
  };
}

/** One picture of it, on its whole sheet. */
async function openParts(level: number, scale: number): Promise<HTMLImageElement> {
  const answer = await fetch(ship);
  if (!answer.ok) throw new Error("The drawing of the ship did not load.");
  // A picture may not fetch another one, so all parts of the ship go into it.
  const parts = (await answer.text()).replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");
  const { x, y, width, height } = SHIP_SHEET;
  return openDrawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width * scale)}" height="${String(height * scale)}" ` +
      `viewBox="${[x, y, width, height].join(" ")}">${parts}${listParts(level).map(use).join("")}</svg>`,
  );
}

interface Part {
  readonly name: string;
  readonly box: Box;
}

/** From behind to in front, as ship/ui/ship-view.tsx draws them. */
function listParts(level: number): readonly Part[] {
  const stage: ShipStage = stageOf(level);
  const [open, shut] = [
    CABINS.filter(({ fromLevel }) => fromLevel <= level),
    CABINS.filter(({ code, fromLevel }) => fromLevel > level && isInHull(code, stage)),
  ];
  return [
    { name: `ship-${String(stage)}`, box: SHIP_SHEET },
    ...open.map(({ code }) => ({ name: `tile-${code}`, box: tileOf(code) })),
    ...shut.map(({ code }) => ({ name: "tile-shut", box: tileOf(code) })),
    ...(stage > 3 ? [{ name: `front-${String(stage)}`, box: SHIP_SHEET }] : []),
  ];
}

const use = ({ name, box }: Part): string =>
  `<use href="#${name}" x="${String(box.x)}" y="${String(box.y)}" width="${String(box.width)}" height="${String(box.height)}"/>`;
