// The names of the furniture, of its sets, of the cabins and of the paints, by their permanent codes. The names may change, the codes never.
import {
  type CabinCode,
  FURNITURE_SETS,
  type FurnitureCode,
  furnitureOf,
  type PaintCode,
  type ShipStage,
} from "@app/core/companion";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { type ShipKey, shipWords } from "../later-words.ts";

/** Returns how to say what a piece of furniture is. Only for what is drawn after `useShipWords`. */
export function useFurnitureName(): (code: FurnitureCode) => string {
  const say = useWords(shipWords);
  return (code) => say(code);
}

const STAGE_NAMES = {
  1: "ship.stage.1",
  2: "ship.stage.2",
  3: "ship.stage.3",
  4: "ship.stage.4",
  5: "ship.stage.5",
} as const satisfies Readonly<Record<ShipStage, ShipKey>>;

/** Returns how the ship is called at each stage. */
export function useStageName(): (stage: ShipStage) => string {
  const say = useWords(shipWords);
  return (stage) => say(STAGE_NAMES[stage]);
}

/** Returns how a cabin is called. */
export function useCabinName(): (cabin: CabinCode) => string {
  const say = useWords(shipWords);
  return (cabin) => say(`cabin.${cabin}`);
}

/** Returns how a paint is called. */
export function usePaintName(): (paint: PaintCode) => string {
  const say = useWords(shipWords);
  return (paint) => say(paint);
}

/** Returns how a piece came: with which day of reading, and to which set it belongs. */
export function useSayFromSea(): (code: FurnitureCode) => string {
  const say = useWords(shipWords);
  return (code) => {
    const { set, step } = furnitureOf(code);
    const values = { set: say(`set.${set}`), step: String(step) };
    return fillText(say(step === 0 ? "thing.firstCatch" : "thing.fromSea"), values);
  };
}

/** Returns the set of a piece in words, with its number in it. */
export function useSaySet(): (code: FurnitureCode) => string {
  const say = useWords(shipWords);
  return (code) => {
    const { set, piece } = furnitureOf(code);
    const pieces = Object.keys(FURNITURE_SETS[set].pieces);
    return fillText(say("catch.set"), {
      set: say(`set.${set}`),
      number: String(pieces.indexOf(piece) + 1),
      all: String(pieces.length),
    });
  };
}
