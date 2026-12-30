// What can be tapped on the whole ship: every cabin, also one that is still a dream, and what bites at the rod.
import { type CabinCode, CABINS, type FurnitureCode, stageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import type { Box } from "../../room/places.ts";
import { placeBy } from "../../room/ui/place-by.ts";
import { ThingIcon } from "../../ui/thing.tsx";
import { shipWords } from "../../later-words.ts";
import { isInHull, LINE_AT_X, tileOf, WATER_AT } from "../ship-map.ts";
import { useCabinName } from "../thing-from-sea.ts";

/** What the buttons of the ship need. */
export interface ShipButtonsProps {
  readonly level: number;
  /** Goes into an open cabin. */
  readonly onEnter: (cabin: CabinCode) => void;
  /** Tells of one that is not open yet. */
  readonly onAsk: (cabin: CabinCode) => void;
  /** The one that is told of. */
  readonly asked: CabinCode | undefined;
  /** The piece of furniture that bites. */
  readonly bites: FurnitureCode | undefined;
  readonly onPull: () => void;
}

const over = ({ x, y, width, height }: Box): ReturnType<typeof placeBy> =>
  placeBy({
    "--room-left": `${String(x)}px`,
    "--room-top": `${String(y)}px`,
    "--room-width": `${String(width)}px`,
    "--room-height": `${String(height)}px`,
  });

/** How large what bites is seen in the water. */
const BITE = 58;

/** Lays a button over each of them. */
export function ShipButtons(props: ShipButtonsProps): ReactNode {
  const { level, onEnter, onAsk, asked, bites, onPull } = props;
  const say = useWords(shipWords);
  const sayCabin = useCabinName();
  const water = WATER_AT[stageOf(level)];
  return (
    <>
      {CABINS.map(({ code, fromLevel }) => {
        const isOpen = fromLevel <= level;
        const values = { cabin: sayCabin(code), level: String(fromLevel) };
        return (
          <button
            key={code}
            ref={over(tileOf(code))}
            type="button"
            className="room-spot ship-cabin"
            data-cabin={code}
            data-state={stateOf(code, isOpen, level)}
            data-shown={asked === code}
            aria-label={fillText(say(isOpen ? "ship.enter" : "ship.locked"), values)}
            onClick={() => {
              if (isOpen) onEnter(code);
              else onAsk(code);
            }}
          >
            {!isOpen && (
              <span className="ship-level" aria-hidden="true">
                {fillText(say("ship.level"), values)}
              </span>
            )}
          </button>
        );
      })}
      {bites && (
        <button
          ref={over({ x: LINE_AT_X - 12, y: water - 8, width: BITE + 12, height: BITE + 22 })}
          type="button"
          className="room-spot ship-bite-spot"
          aria-label={say("catch.pull")}
          onClick={onPull}
        >
          <span className="ship-bite">
            <ThingIcon of={bites} />
          </span>
        </button>
      )}
    </>
  );
}

function stateOf(code: CabinCode, isOpen: boolean, level: number): "open" | "shut" | "dream" {
  if (isOpen) return "open";
  return isInHull(code, stageOf(level)) ? "shut" : "dream";
}
