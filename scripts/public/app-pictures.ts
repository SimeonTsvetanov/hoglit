// The drawings of the app as pictures for the website: the ship in each of its five sizes, with its cabins open, and a few things
// that the hedgehog owns. They are cut out of the sheets of the app when the website is built, so nothing is drawn twice.
import type { ShipStage } from "@app/core/companion";
import { CABINS } from "@app/core/companion";
import { isInHull, SHIP_SHEET, tileOf } from "@app/app/ship";
import { ExpectedFailure } from "../shared/expected-failure.ts";

const PICTURES = "app/src/features/companion";
/** The sheet with every part of the ship. */
const SHIP_SOURCE = `${PICTURES}/ship/pictures/ship-boat.svg`;
const GIFTS_SOURCE = `${PICTURES}/room/pictures/room-gifts.svg`;
const FINDS_SOURCE = `${PICTURES}/finds/finds.svg`;
const GUESTS_SOURCE = `${PICTURES}/guests/guests.svg`;
/** What stands beside the numbers of the home page, each with the sheet that it is on. */
const THINGS = {
  typewriter: GIFTS_SOURCE,
  telescope: GIFTS_SOURCE,
  "ship-wheel": GIFTS_SOURCE,
  doubloon: FINDS_SOURCE,
  "mushroom-lamp": GIFTS_SOURCE,
  scallop: FINDS_SOURCE,
  violin: GIFTS_SOURCE,
  "white-rabbit": GUESTS_SOURCE,
} as const;

/** One of these things: its picture on the website is `thing-<name>.svg`. */
export type ThingName = keyof typeof THINGS;
/** The sizes of the ship, from the small boat to the great ship. */
export const SHIP_STAGES: readonly ShipStage[] = [1, 2, 3, 4, 5];
/** What swims, flies and stands around it: the name on the website and in the sheet. */
const AROUND = { island: "far-island", whale: "far-whale", fish: "far-fish", gull: "far-gull" };

/** Where a part lies, in the units of the sheet. */
interface Place {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Returns the pictures, by their path on the website.
 *
 * @param read - Returns the text of a file of the repository.
 */
export function renderAppPictures(read: (path: string) => string): ReadonlyMap<string, string> {
  const sheet = read(SHIP_SOURCE);
  return new Map([
    ...Object.entries(THINGS).map(
      ([name, source]) => [`thing-${name}.svg`, drawAlone(read(source), name)] as const,
    ),
    ...SHIP_STAGES.map((stage) => [`ship-${String(stage)}.svg`, drawShip(sheet, stage)] as const),
    ...Object.entries(AROUND).map(
      ([name, part]) => [`${name}.svg`, drawAlone(sheet, part)] as const,
    ),
  ]);
}

/** In the order of the app: the hull, the cabins in it, and what stands before them. */
function drawShip(sheet: string, stage: ShipStage): string {
  const cabins = CABINS.filter(
    ({ code }) => isInHull(code, stage) || (stage === 5 && code === "lookout"),
  );
  const parts = [
    place(sheet, `ship-${String(stage)}`, SHIP_SHEET),
    ...cabins.map(({ code }) => place(sheet, `tile-${code}`, tileOf(code))),
    ...(stage > 3 ? [place(sheet, `front-${String(stage)}`, SHIP_SHEET)] : []),
  ];
  return svg(viewBoxOf(SHIP_SHEET), parts.join(""));
}

function drawAlone(sheet: string, id: string): string {
  const { viewBox, body } = partOf(sheet, id);
  return svg(viewBox, body);
}

function place(sheet: string, id: string, { x, y, width, height }: Place): string {
  const { viewBox, body } = partOf(sheet, id);
  const numbers = { x, y, width, height };
  const size = Object.entries(numbers).map(([name, value]) => `${name}="${String(value)}"`);
  return `<svg ${size.join(" ")} viewBox="${viewBox}">${body}</svg>`;
}

/** Cuts a part out of the sheet. */
function partOf(sheet: string, id: string): { readonly viewBox: string; readonly body: string } {
  const match = new RegExp(`<symbol id="${id}" viewBox="([^"]+)"[^>]*>(.*?)</symbol>`, "s").exec(
    sheet,
  );
  const [, viewBox, body] = match ?? [];
  if (viewBox === undefined || body === undefined) {
    throw new ExpectedFailure(
      `No sheet of ${PICTURES} has the part "${id}" any more: name the new one in scripts/public/app-pictures.ts.`,
    );
  }
  return { viewBox, body };
}

const viewBoxOf = ({ x, y, width, height }: Place): string => [x, y, width, height].join(" ");

const svg = (viewBox: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>\n`;
