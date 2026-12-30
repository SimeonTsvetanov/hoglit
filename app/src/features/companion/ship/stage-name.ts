// How the ship is called as it grows. Apart from the names of its things, which come with all the furniture.
import type { ShipStage } from "@app/core/companion";
import { useWords } from "../../../shell/words/index.ts";
import { type ShipKey, shipWords } from "../later-words.ts";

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
