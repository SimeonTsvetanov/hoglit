// The buttons over the places of the gifts. In the room each thing that the reader has put somewhere answers a tap, and on a wall
// from near the free places too; while a thing is in the hand, every place where it fits shines and waits for it.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { useThingName } from "../../thing-names.ts";
import { roomWords } from "../../later-words.ts";
import { type GiftPlace, spotOf } from "../gift-places.ts";
import type { Box } from "../places.ts";
import { placeBy } from "./place-by.ts";
import { usePlaceName } from "./place-names.ts";
import type { Gifts } from "./use-gifts.ts";

interface PlaceButtonsProps {
  readonly gifts: Gifts;
  /** The wall or the floor whose places these are. */
  readonly on: ReturnType<typeof spotOf>["on"];
  /** The place that is near. */
  readonly shown: GiftPlace | undefined;
}

/** Lays a button over each place that can do something now. */
export function PlaceButtons({ gifts, on, shown }: PlaceButtonsProps): ReactNode {
  return gifts.places
    .filter((place) => spotOf(place).on === on)
    .map((place) => (
      <PlaceButton
        key={place}
        place={place}
        box={spotOf(place).box}
        gifts={gifts}
        isShown={place === shown}
      />
    ));
}

/** The same for what stands on the bookcase, while the wall behind it faces the reader. */
export function BookcaseButtons({ gifts, shown }: Omit<PlaceButtonsProps, "on">): ReactNode {
  return gifts.places.map((place) => {
    const box = spotOf(place).onTurnedWall;
    return (
      box && (
        <PlaceButton key={place} place={place} box={box} gifts={gifts} isShown={place === shown} />
      )
    );
  });
}

interface PlaceButtonProps extends Pick<PlaceButtonsProps, "gifts"> {
  readonly place: GiftPlace;
  readonly box: Box;
  readonly isShown: boolean;
}

function PlaceButton({ place, box, gifts, isShown }: PlaceButtonProps): ReactNode {
  const say = useWords(roomWords);
  const sayThing = useThingName();
  const sayPlace = usePlaceName();
  const there = gifts.arrangement.placed.get(place);
  const thing = there === undefined ? say("place.free") : sayThing(there);
  const isOpen = gifts.hand !== undefined;
  const isFree = there === undefined;
  return (
    <button
      ref={placeBy({
        "--room-left": `${String(box.x)}px`,
        "--room-top": `${String(box.y)}px`,
        "--room-width": `${String(box.width)}px`,
        "--room-height": `${String(box.height)}px`,
      })}
      type="button"
      className="room-spot room-place"
      data-place={place}
      data-open={isOpen}
      data-free={isFree && !isOpen}
      data-shown={isShown}
      aria-label={
        isOpen || isFree
          ? fillText(say("place.put"), { place: sayPlace(place), thing })
          : fillText(say("place.holds"), { place: sayPlace(place), thing })
      }
      onClick={(event) => {
        event.stopPropagation(); // the wall behind it answers taps too
        gifts.touchPlace(place);
      }}
    />
  );
}

/** How far beside a place a finger may land, in pixels. */
const REACH = 48;

/**
 * Finds the shining place that is nearest to a tap. On a small phone a place of the shelf is smaller than the tip of a finger.
 *
 * @returns Its button, or `undefined` when none is near.
 */
export function nearestPlace(
  room: Element,
  { clientX, clientY }: { readonly clientX: number; readonly clientY: number },
): HTMLElement | undefined {
  const buttons = [...room.querySelectorAll<HTMLElement>('.room-place[data-open="true"]')];
  const [nearest] = buttons
    .map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return { button, far: Math.hypot(x + width / 2 - clientX, y + height / 2 - clientY) };
    })
    .toSorted((one, other) => one.far - other.far);
  return nearest && nearest.far <= REACH ? nearest.button : undefined;
}
