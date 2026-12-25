// All that can be tapped in the room, above every drawing: a button for each thing, in the order in which they are read, and
// the bare wall behind them.
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import { type NearPlace, PLACE_OF, type Thing, THINGS } from "../places.ts";
import { placeBy } from "./place-by.ts";
import { PlaceButtons } from "./place-buttons.tsx";
import type { Gifts } from "./use-gifts.ts";
import { OnWall } from "./wall.tsx";

interface SpotProps {
  /** How a screen reader calls a thing: its name, and what it says now. */
  readonly nameOf: (thing: Thing) => string;
  readonly onTouch: (place: NearPlace) => void;
}

interface SpotsProps extends SpotProps {
  readonly view: RoomView["wall"];
  readonly gifts: Gifts;
  /** While the room is arranged, only the places of the gifts answer. */
  readonly isArranging: boolean;
  /** Whether the bed leads anywhere: without an audiobook it is only a bed. */
  readonly hasBed: boolean;
  /** The button over the hedgehog. */
  readonly hedgehog: ReactNode;
}

/** Lays the buttons over the things of the room. */
export function Spots(props: SpotsProps): ReactNode {
  const { view, gifts, isArranging, hasBed, hedgehog, nameOf, onTouch } = props;
  const spot = (thing: Thing): ReactNode =>
    !isArranging && <Spot thing={thing} nameOf={nameOf} onTouch={onTouch} />;
  const wall = isArranging ? { view } : { view, onTouch };
  return (
    <>
      <OnWall wall="leftWall" {...wall}>
        {spot("calendar")}
        <div className="room-bookcase">{spot("bookcase")}</div>
        <PlaceButtons gifts={gifts} on="leftWall" />
      </OnWall>
      <OnWall wall="rightWall" {...wall}>
        {spot("clock")}
        {spot("window")}
        {spot("ruler")}
        <PlaceButtons gifts={gifts} on="rightWall" />
      </OnWall>
      <div className="room-rest" inert={view !== undefined}>
        {spot("desk")}
        {spot("gift")}
        {!isArranging && hedgehog}
        {spot("gramophone")}
        {spot("lighthouse")}
        {spot("jar")}
        {hasBed && spot("bed")}
        <PlaceButtons gifts={gifts} on="floor" />
      </div>
    </>
  );
}

function Spot({ thing, nameOf, onTouch }: SpotProps & { readonly thing: Thing }): ReactNode {
  const { box, light } = PLACE_OF[thing];
  return (
    <button
      ref={placeBy({
        "--room-left": `${String(box.x)}px`,
        "--room-top": `${String(box.y)}px`,
        "--room-width": `${String(box.width)}px`,
        "--room-height": `${String(box.height)}px`,
        "--room-light-x": `${String(light.x)}px`,
        "--room-light-y": `${String(light.y)}px`,
        // The lights breathe one after the other, in the order in which the things are read.
        "--room-turn": THINGS.indexOf(thing),
      })}
      type="button"
      className="room-spot"
      data-thing={thing}
      aria-label={nameOf(thing)}
      onClick={(event) => {
        event.stopPropagation(); // a tap beside the things is for the wall behind them
        onTouch(thing);
      }}
    >
      <span className="room-light" />
    </button>
  );
}
