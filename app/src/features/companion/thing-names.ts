// What a thing in the room is called: a gift by its name in the texts of the room, a reward by its name in the cabinet.
import { useRewardNameWhenThere } from "../../shell/emblems/index.ts";
import { useWords } from "../../shell/words/index.ts";
import { useGiftName } from "./gift-names.ts";
import { isMedal, rewardIn, type ThingCode } from "./thing-codes.ts";
import { roomWords } from "./words.ts";

/** Returns how to say what a thing is. Only for what is drawn after `useRoomWords`. */
export function useThingName(): (code: ThingCode) => string {
  const say = useWords(roomWords);
  const sayGift = useGiftName();
  const sayReward = useRewardNameWhenThere();
  return (code) => {
    if (!isMedal(code)) return sayGift(code);
    const reward = rewardIn(code);
    // The names come with the first look into the cabinet; the room opens without them too.
    return (reward && sayReward(reward)) ?? say("arrange.medal");
  };
}
