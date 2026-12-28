// Everything that happens on the ship while it is open: where the reader is, what is near, what is in the hand, what was pulled out of
// the sea and what is being told.
import { type CabinCode, cabinsUpTo, type FurnitureCode, levelOfCabin } from "@app/core/companion";
import type { ModuleContext } from "@app/core/contracts";
import { useState } from "react";
import { useWords } from "../../../../shell/words/index.ts";
import type { CompanionView } from "../../companion-store.ts";
import type { NearPlace } from "../../room/near-place.ts";
import { gatherFacts, type RoomFacts } from "../../room/room-facts.ts";
import { type Gifts, useGifts } from "../../room/ui/use-gifts.ts";
import { type RoomTime, useRoomLight } from "../../room/ui/use-room-light.ts";
import { useRoomSizes } from "../../room/ui/use-room-sizes.ts";
import { useTouches } from "../../room/ui/use-touches.ts";
import { useWays, type Ways } from "../../room/ui/use-ways.ts";
import { storageOf } from "../../tour/kept-by.ts";
import { companionWords } from "../../words.ts";
import { gatherShipFacts, type ShipFacts } from "../ship-facts.ts";
import { suitableCabin } from "../suitable-cabin.ts";
import { keepVoyage } from "../voyage.ts";
import type { Neighbours } from "./cabin-bar.tsx";
import { goOn, type Tale } from "./ship-story.tsx";
import { type Travel, useTravel } from "./use-travel.ts";

type Known = Extract<CompanionView, { readonly state: "read" }>;

/** All of it. */
export interface OnShip extends Pick<ReturnType<typeof useRoomSizes>, "sizes" | "refs"> {
  readonly name: string;
  readonly facts: RoomFacts;
  readonly numbers: ShipFacts;
  readonly time: RoomTime;
  readonly ways: Ways;
  readonly touches: ReturnType<typeof useTouches>;
  readonly near: NearPlace | undefined;
  readonly gifts: Gifts;
  readonly travel: Travel;
  readonly neighbours: Neighbours;
  readonly colours: Known["colours"];
  /** The cabin in which the reader is, or was last. */
  readonly cabin: CabinCode;
  /** How often the hedgehog was petted. */
  readonly pets: number;
  readonly pet: () => void;
  readonly tale: Tale | undefined;
  readonly tellOn: () => void;
  /** The closed cabin that is told of on the whole ship. */
  readonly asked: CabinCode | undefined;
  readonly ask: (cabin: CabinCode | undefined) => void;
  /** What was just pulled out of the sea, and what becomes of it. */
  readonly caught: FurnitureCode | undefined;
  readonly pull: () => void;
  readonly placeCaught: (() => void) | undefined;
  readonly layDown: () => void;
  /** Lays all that still bites into the chest too. */
  readonly pullAll: () => void;
}

/** What there is to tell when the reader comes in: the story once, and later each cabin that was built meanwhile. */
function taleFor(seen: number, open: readonly CabinCode[]): Tale | undefined {
  if (seen === 0) return { kind: "story", part: 0 };
  const [newest, last] = [open.at(-1), open[seen - 1]];
  if (newest === undefined || last === undefined || open.length <= seen) return undefined;
  return { kind: "built", cabin: newest, levelBefore: levelOfCabin(last) };
}

/** Keeps all of it. */
export function useShip(context: ModuleContext, known: Known): OnShip {
  const sayHedgehog = useWords(companionWords);
  const { sizes, refs } = useRoomSizes();
  const time = useRoomLight();
  const ways = useWays();
  const touches = useTouches(ways);
  const { near, bringNear } = touches;
  const facts = gatherFacts(known.records, known.goal, known.openedFinds, known.outfit);
  const { level } = facts.growth;
  const cabins = cabinsUpTo(level);
  const [tale, setTale] = useState(() => taleFor(known.cabins, cabins));
  const [asked, setAsked] = useState<CabinCode>();
  const [pets, setPets] = useState(0);
  const travel = useTravel(tale ? "ship" : "home", cabins);
  const [last, setLast] = useState<CabinCode>("home");
  if (travel.at !== "ship" && travel.at !== last) setLast(travel.at);
  const cabin = travel.at === "ship" ? last : travel.at;
  const { things, medals } = known;
  const reached = { level, steps: facts.finds.steps };
  const gifts = useGifts({ context, reached, cabin, things, medals, near, bringNear });
  return {
    name: known.name ?? sayHedgehog("screen.title"),
    ...{
      sizes,
      refs,
      facts,
      time,
      ways,
      touches,
      near,
      gifts,
      travel,
      cabin,
      pets,
      tale,
      asked,
      ask: setAsked,
    },
    numbers: gatherShipFacts(known.records, facts, medals.length),
    neighbours: { at: travel.at, cabins, go: travel.go },
    colours: known.colours,
    pet: () => {
      setPets(pets + 1);
    },
    tellOn: () => {
      const next = tale && goOn(tale);
      setTale(next);
      if (tale === undefined || next !== undefined) return;
      void keepVoyage(storageOf(context), { level, cabins: cabins.length });
      travel.go(tale.kind === "built" ? tale.cabin : "home");
    },
    ...useCatch(gifts, cabins, travel),
  };
}

type Catching = Pick<OnShip, "caught" | "pull" | "placeCaught" | "layDown" | "pullAll">;

/** Pulls the oldest piece that bites. It is the reader's in the same moment, whatever they do with it then. */
function useCatch(gifts: Gifts, cabins: readonly CabinCode[], { go }: Travel): Catching {
  const [caught, setCaught] = useState<FurnitureCode>();
  const suits = caught && suitableCabin(caught, cabins, gifts.arrangement.placed);
  return {
    caught,
    pull: () => {
      const [code] = gifts.arrangement.inSea;
      if (code === undefined) return;
      setCaught(code);
      gifts.keep([code]);
    },
    placeCaught:
      caught && suits
        ? () => {
            setCaught(undefined);
            go(suits);
            gifts.takeUp(caught);
          }
        : undefined,
    layDown: () => {
      setCaught(undefined);
    },
    pullAll: () => {
      setCaught(undefined);
      gifts.keep(gifts.arrangement.inSea);
    },
  };
}
