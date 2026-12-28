// The drawings of the ship: the whole of it, each cabin, and the furniture, one file for each set.
import {
  type CabinCode,
  type FurnitureCode,
  furnitureOf,
  type FurnitureSet,
} from "@app/core/companion";
import { holdingOfThing, type ThingCode } from "../thing-codes.ts";
import type { FurnishedCabin } from "../room/gift-places.ts";
import galleyCabin from "./pictures/ship-cabin-galley.svg";
import libraryCabin from "./pictures/ship-cabin-library.svg";
import musicCabin from "./pictures/ship-cabin-music.svg";
import findsCabin from "./pictures/ship-cabin-finds.svg";
import guestCabin from "./pictures/ship-cabin-guest.svg";
import chartCabin from "./pictures/ship-cabin-chart.svg";
import gardenCabin from "./pictures/ship-cabin-garden.svg";
import lookoutCabin from "./pictures/ship-cabin-lookout.svg";
import driftSet from "./pictures/ship-furn-drift.svg";
import galleySet from "./pictures/ship-furn-galley.svg";
import readingSet from "./pictures/ship-furn-reading.svg";
import musicSet from "./pictures/ship-furn-music.svg";
import cloudSet from "./pictures/ship-furn-cloud.svg";
import forestSet from "./pictures/ship-furn-forest.svg";
import treasureSet from "./pictures/ship-furn-treasure.svg";
import winterSet from "./pictures/ship-furn-winter.svg";
import sweetSet from "./pictures/ship-furn-sweet.svg";
import picnicSet from "./pictures/ship-furn-picnic.svg";
import guestSet from "./pictures/ship-furn-guest.svg";
import chartSet from "./pictures/ship-furn-chart.svg";
import gardenSet from "./pictures/ship-furn-garden.svg";
import starsSet from "./pictures/ship-furn-stars.svg";
import ship from "./pictures/ship-boat.svg";

/**
 * The whole ship, in parts: `ship-1` to `ship-5` by its size, `dream` for the outline of the largest, and `tile-` with the code of a
 * cabin for what is seen of it from outside.
 */
export const SHIP: string = ship;

/** The drawing of each cabin, in parts: its walls, its floor, what stands in front, and the thing with a function. */
export const CABIN_PICTURES: Readonly<Record<FurnishedCabin, string>> = {
  galley: galleyCabin,
  library: libraryCabin,
  music: musicCabin,
  finds: findsCabin,
  guest: guestCabin,
  chart: chartCabin,
  garden: gardenCabin,
  lookout: lookoutCabin,
};

const FURNITURE_PICTURES: Readonly<Record<FurnitureSet, string>> = {
  drift: driftSet,
  galley: galleySet,
  reading: readingSet,
  music: musicSet,
  cloud: cloudSet,
  forest: forestSet,
  treasure: treasureSet,
  winter: winterSet,
  sweet: sweetSet,
  picnic: picnicSet,
  guest: guestSet,
  chart: chartSet,
  garden: gardenSet,
  stars: starsSet,
};

/** Returns the file for a cabin, or `undefined` for the first one, whose pictures are in ../room/pictures.ts. */
export const pictureOfCabin = (cabin: CabinCode): string | undefined =>
  cabin === "home" ? undefined : CABIN_PICTURES[cabin];

/** Returns the drawing of a piece of furniture. */
export function drawingOfFurniture(code: FurnitureCode): string {
  const { set, piece } = furnitureOf(code);
  return `${FURNITURE_PICTURES[set]}#${piece}`;
}

/** Says whether a drawing is wide and low, as that of a rug. */
export const isLowerThanWide = (code: ThingCode): boolean => holdingOfThing(code) === "rug";
