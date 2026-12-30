// The words below the whole ship: how far it has grown and what comes next, or of a cabin that is not open yet.
import {
  type CabinCode,
  levelOfCabin,
  nextCabin,
  nextFurniture,
  stageOf,
} from "@app/core/companion";
import type { ReactNode, RefCallback } from "react";
import { Button, IconButton } from "../../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../../shell/words/index.ts";
import { roomWords, shipWords } from "../../later-words.ts";
import { useStageName } from "../stage-name.ts";
import { useCabinName } from "../thing-from-sea.ts";

interface ShipCardProps {
  readonly level: number;
  readonly steps: number;
  /** The closed cabin that was tapped. */
  readonly asked: CabinCode | undefined;
  readonly onForget: () => void;
  /** Goes into the cabin where the reader was last. */
  readonly onEnter: () => void;
  readonly panel: RefCallback<HTMLElement>;
}

/** Draws them. */
export function ShipCard(props: ShipCardProps): ReactNode {
  const { level, steps, asked, onForget, onEnter, panel } = props;
  const say = useWords(shipWords);
  const sayRoom = useWords(roomWords);
  const sayCount = useSayCount(shipWords);
  const sayCabin = useCabinName();
  const sayStage = useStageName();
  const next = asked ?? nextCabin(level);
  const furniture = nextFurniture(steps);
  const whatIsNext =
    next &&
    fillText(say("ship.next.level"), { level: String(levelOfCabin(next)), now: String(level) });
  return (
    <div ref={panel} className="room-panel ship-card" aria-live="polite">
      <div className="room-panel-head">
        <h2>{asked ? sayCabin(asked) : sayStage(stageOf(level))}</h2>
        {asked && <IconButton icon="close" label={sayRoom("room.back")} onClick={onForget} />}
      </div>
      {next === undefined ? (
        <p>
          {say("ship.all")} {say("ship.all.how")}
        </p>
      ) : (
        <p>
          {!asked && fillText(say("ship.next"), { cabin: sayCabin(next) })} {whatIsNext}
        </p>
      )}
      {!asked && furniture && (
        <p className="ship-card-more">
          {sayCount("ship.furniture", furniture.step - steps)} {say("ship.day")}
        </p>
      )}
      {!asked && (
        <Button kind="main" onClick={onEnter}>
          {say("story.go")}
        </Button>
      )}
    </div>
  );
}
