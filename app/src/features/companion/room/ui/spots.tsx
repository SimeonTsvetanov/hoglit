// All that can be tapped in the room, above every drawing: a button for each thing, in the order in which they are read, and
// the bare wall behind them.
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import { type NearPlace, PLACE_OF, type Thing } from "../places.ts";
import { placeBy } from "./place-by.ts";
import { OnWall } from "./wall.tsx";

interface SpotProps {
  /** How a screen reader calls a thing: its name, and what it says now. */
  readonly nameOf: (thing: Thing) => string;
  readonly onTouch: (place: NearPlace) => void;
}

interface SpotsProps extends SpotProps {
  readonly view: RoomView["wall"];
  /** Whether the bed leads anywhere: without an audiobook it is only a bed. */
  readonly hasBed: boolean;
  /** The button over the hedgehog. */
  readonly hedgehog: ReactNode;
}

/** Lays the buttons over the things of the room. */
export function Spots({ view, hasBed, hedgehog, ...spot }: SpotsProps): ReactNode {
  const { onTouch } = spot;
  return (
    <>
      <OnWall wall="leftWall" view={view} onTouch={onTouch}>
        <Spot thing="year" {...spot} />
        <Spot thing="calendar" {...spot} />
        <div className="room-bookcase">
          <Spot thing="bookcase" {...spot} />
        </div>
      </OnWall>
      <OnWall wall="rightWall" view={view} onTouch={onTouch}>
        <Spot thing="clock" {...spot} />
        <Spot thing="window" {...spot} />
        <Spot thing="ruler" {...spot} />
      </OnWall>
      <div className="room-rest" inert={view !== undefined}>
        <Spot thing="desk" {...spot} />
        <Spot thing="gift" {...spot} />
        {hedgehog}
        <Spot thing="gramophone" {...spot} />
        <Spot thing="aloe" {...spot} />
        {hasBed && <Spot thing="bed" {...spot} />}
      </div>
    </>
  );
}

function Spot({ thing, nameOf, onTouch }: SpotProps & { readonly thing: Thing }): ReactNode {
  const { x, y, width, height } = PLACE_OF[thing].box;
  return (
    <button
      ref={placeBy({
        "--room-left": `${String(x)}px`,
        "--room-top": `${String(y)}px`,
        "--room-width": `${String(width)}px`,
        "--room-height": `${String(height)}px`,
      })}
      type="button"
      className="room-spot"
      data-thing={thing}
      aria-label={nameOf(thing)}
      onClick={(event) => {
        event.stopPropagation(); // a tap beside the things is for the wall behind them
        onTouch(thing);
      }}
    />
  );
}
