// What a thing in a cabin is called: a gift by its name in the texts of the room, furniture by that in the texts of the ship, a reward by
// its name in the cabinet.
import { useRewardNameWhenThere } from "../../shell/emblems/index.ts";
import { isFurnitureCode, levelOfGift } from "@app/core/companion";
import { fillText, useWords } from "../../shell/words/index.ts";
import { useGiftName } from "./gift-names.ts";
import { useFurnitureName, useSayFromSea } from "./ship/thing-from-sea.ts";
import { isMedal, rewardIn } from "./medal-codes.ts";
import type { ThingCode } from "./thing-codes.ts";
import { roomWords } from "./later-words.ts";

/** Returns how to say what a thing is. Only for what is drawn after `useRoomWords` and `useShipWords`. */
export function useThingName(): (code: ThingCode) => string {
  const say = useWords(roomWords);
  const sayGift = useGiftName();
  const sayFurniture = useFurnitureName();
  const sayReward = useRewardNameWhenThere();
  return (code) => {
    if (isFurnitureCode(code)) return sayFurniture(code);
    if (!isMedal(code)) return sayGift(code);
    const reward = rewardIn(code);
    // The names come with the first look into the cabinet; the room opens without them too.
    return (reward && sayReward(reward)) ?? say("arrange.medal");
  };
}

/** Returns how to say where a thing came from, `undefined` for a reward: what earned it is said by the cabinet. */
export function useSayFrom(): (code: ThingCode) => string | undefined {
  const say = useWords(roomWords);
  const sayFromSea = useSayFromSea();
  return (code) => {
    if (isMedal(code)) return undefined;
    if (isFurnitureCode(code)) return sayFromSea(code);
    return fillText(say("arrange.from"), { level: String(levelOfGift(code)) });
  };
}
