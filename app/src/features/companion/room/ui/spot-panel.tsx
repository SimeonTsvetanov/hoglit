// The panel of one place for gifts: what is there and how the reader came by it. The thing stays where it is until the reader
// moves it, puts it away, or chooses another one for the same place.
import type { RewardCode } from "@app/core/rewards";
import type { ReactNode, RefCallback } from "react";
import { useRewardNamesState, useSayHowEarned } from "../../../../shell/emblems/index.ts";
import { FailureNote } from "../../../../shell/layers/index.ts";
import { Button } from "../../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeDay } from "../../../../shell/words/index.ts";
import { rewardIn } from "../../medal-codes.ts";
import type { ThingCode } from "../../thing-codes.ts";
import { useSayFrom, useThingName } from "../../thing-names.ts";
import { ThingIcon } from "../../ui/thing.tsx";
import { roomWords } from "../../later-words.ts";
import type { GiftPlace } from "../gift-places.ts";
import { Chest } from "./chest.tsx";
import { type NearWords, wordsOf } from "./describe-kit.ts";
import { usePlaceName } from "./place-names.ts";
import { RoomPanel } from "./room-panel.tsx";
import type { Gifts } from "./use-gifts.ts";

/** What the panel of a place needs. */
export interface SpotPanelProps {
  readonly place: GiftPlace;
  readonly gifts: Gifts;
  /** The day on which each reward was earned, by its code. */
  readonly earned: ReadonlyMap<unknown, string>;
  readonly panel: RefCallback<HTMLElement>;
  readonly onBack: () => void;
}

/** Says what is at the place, and what can be done with it. */
export function SpotPanel({ place, gifts, earned, panel, onBack }: SpotPanelProps): ReactNode {
  const say = useWords(roomWords);
  const thing = gifts.arrangement.placed.get(place);
  const words = useSpotWords(place, gifts, earned);
  const choices = gifts.choicesFor(place);
  return (
    <RoomPanel
      words={words}
      picture={thing && <ThingIcon of={thing} />}
      panel={panel}
      onBack={onBack}
    >
      {gifts.failure && <FailureNote failure={gifts.failure} />}
      {thing && (
        <div className="room-spot-actions">
          <Button
            kind="main"
            onClick={() => {
              gifts.moveFrom(place);
            }}
          >
            {say("spot.move")}
          </Button>
          <Button
            onClick={() => {
              gifts.clearPlace(place);
            }}
          >
            {say("spot.putAway")}
          </Button>
        </div>
      )}
      {choices.length > 0 && (
        <>
          <p className="room-chest-title">{say(thing ? "spot.instead" : "spot.choose")}</p>
          <Chest
            name={say("arrange.chest")}
            things={choices}
            onTake={(code) => {
              gifts.putThere(code, place);
            }}
          />
        </>
      )}
    </RoomPanel>
  );
}

/** Its name and how the reader came by it, or what a free place says. */
function useSpotWords(
  place: GiftPlace,
  { arrangement, lastPut }: Gifts,
  earned: SpotPanelProps["earned"],
): NearWords {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const sayPlace = usePlaceName();
  const [language] = useLanguage();
  const thing = arrangement.placed.get(place);
  if (thing !== undefined) {
    const day = earned.get(rewardIn(thing));
    return wordsOf(sayThing(thing), [
      <HowItCame key="how" of={thing} />,
      day && fillText(say("spot.earnedOn"), { day: writeDay(day, language, true) }),
    ]);
  }
  const wasPutAway = lastPut !== undefined && lastPut.place === undefined;
  return wordsOf(say("spot.free"), [
    wasPutAway ? fillText(say("spot.inChest"), { thing: sayThing(lastPut.code) }) : sayPlace(place),
  ]);
}

function HowItCame({ of }: { readonly of: ThingCode }): ReactNode {
  const say = useWords(roomWords);
  const sayFrom = useSayFrom();
  const areTextsThere = useRewardNamesState() === "there";
  const from = sayFrom(of);
  if (from !== undefined) return from;
  const code = rewardIn(of);
  // Without a connection its texts can be missing. The reward is the reader's all the same.
  return code !== undefined && areTextsThere ? <HowEarned code={code} /> : say("arrange.earned");
}

function HowEarned({ code }: { readonly code: RewardCode }): ReactNode {
  return useSayHowEarned()(code);
}
