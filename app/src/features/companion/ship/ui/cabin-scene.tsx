// A later cabin: its walls and its floor in its own colours, what always stands there, and what the reader has put into it. It holds no
// text.
import { type ReactNode, useId } from "react";
import type { RoomView } from "../../room/camera.ts";
import type { FurnishedCabin, GiftPlace } from "../../room/gift-places.ts";
import { type NearPlace, spotIn } from "../../room/near-place.ts";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import type { RoomFacts } from "../../room/room-facts.ts";
import { HedgehogOnRug } from "../../room/ui/floor.tsx";
import { Garland, GiftsInPlace } from "../../room/ui/gifts-in-place.tsx";
import { Shade } from "../../room/ui/drawings/shade.tsx";
import { placeBy } from "../../room/ui/place-by.ts";
import { PlaceButtons } from "../../room/ui/place-buttons.tsx";
import { PetButton, type PetButtonProps } from "../../room/ui/scene.tsx";
import type { Gifts } from "../../room/ui/use-gifts.ts";
import type { RoomTime } from "../../room/ui/use-room-light.ts";
import { OnWall } from "../../room/ui/wall.tsx";
import { CabinWalls } from "./cabin-walls.tsx";
import { Part } from "./part.tsx";

const PICTURE = "0 0 390 844";
/** With so many things in their places a cabin gets its curtains, and later all that makes it cosy. */
const COSY_FROM = [4, 8] as const;

interface CabinSceneProps {
  readonly cabin: FurnishedCabin;
  readonly view: RoomView;
  readonly near: NearPlace | undefined;
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly gifts: Gifts;
  /** The months of this year in which there was a book, as 1 to 12: each has a plant in the greenhouse. */
  readonly months: readonly number[];
  readonly pet: PetButtonProps & { readonly count: number };
  /** How a screen reader calls the thing with a function, and what a tap on it does. */
  readonly fixture: {
    readonly label: string;
    readonly isAwake: boolean;
    readonly onTouch: () => void;
  };
}

/** Draws the cabin. */
export function CabinScene(props: CabinSceneProps): ReactNode {
  const { cabin, view, near, facts, time, gifts, pet, fixture, months } = props;
  const { light } = time;
  const { placed } = gifts.arrangement;
  const at = (...names: readonly string[]): readonly GiftPlace[] =>
    names.map((name) => `${cabin}:${name}` as GiftPlace);
  const count = [...placed.keys()].filter((place) => place.startsWith(`${cabin}:`)).length;
  const cosiness = COSY_FROM.filter((from) => count >= from).length;
  const put = { placed, light };
  const { x, y, scale } = view.room;
  return (
    <div
      ref={placeBy({
        "--room-x": `${String(x)}px`,
        "--room-y": `${String(y)}px`,
        "--room-scale": scale,
        "--room-seen": scale,
        "--room-light": ROOM_COLOURS.light,
        "--room-glow": ROOM_COLOURS.goldLight,
        "--room-shade": ROOM_COLOURS.shade,
        "--room-ink": ROOM_COLOURS.ink,
      })}
      className="room-camera"
      data-lights={near === undefined}
    >
      <svg className="room-drawing" viewBox={PICTURE} aria-hidden="true">
        <CabinWalls {...{ cabin, cosiness, months, time, placed }} />
        <Shade darkness={light.darkness}>
          <Part of={cabin} name="wide" />
        </Shade>
        <Shade darkness={light.darkness}>
          {!placed.has(`${cabin}:rug`) && <Part of={cabin} name="plain-rug" />}
          <Part of={cabin} name="floor" />
          {cosiness > 1 && <Part of={cabin} name="cosy-floor" />}
        </Shade>
        <GiftsInPlace {...put} places={at("rug", "floor-1")} />
        {/* It has a light of its own. */}
        <Shade darkness={light.darkness * 0.45}>
          <Part of={cabin} name="fixture" />
          {fixture.isAwake && <Part of={cabin} name="fixture-on" />}
        </Shade>
        <GiftsInPlace {...put} places={at("floor-2")} />
      </svg>
      <HedgehogOnRug facts={facts} pets={pet.count} />
      <svg className="room-drawing" viewBox={PICTURE} aria-hidden="true">
        <GiftsInPlace {...put} places={at("floor-3")} />
        <Shade darkness={light.darkness}>
          <Part of={cabin} name="front" />
        </Shade>
        <Garland {...put} place={`${cabin}:garland`} />
        <LampLight strength={light.lamps} />
      </svg>
      <CabinButtons {...{ gifts, near, pet, fixture }} />
    </div>
  );
}

/** The warm light of the lamps in the evening, over the middle of the cabin and beside its fixture. */
function LampLight({ strength }: { readonly strength: number }): ReactNode {
  const id = useId();
  if (strength === 0) return null;
  const warm = `url(#${CSS.escape(id)})`;
  return (
    <g opacity={strength}>
      <radialGradient id={id}>
        <stop offset="0" stopColor={ROOM_COLOURS.goldLight} stopOpacity=".42" />
        <stop offset=".5" stopColor={ROOM_COLOURS.goldLight} stopOpacity=".17" />
        <stop offset="1" stopColor={ROOM_COLOURS.goldLight} stopOpacity="0" />
      </radialGradient>
      <ellipse cx="195" cy="470" rx="330" ry="270" fill={warm} />
      <ellipse cx="322" cy="420" rx="130" ry="115" fill={warm} />
    </g>
  );
}

type CabinButtonsProps = Pick<CabinSceneProps, "gifts" | "near" | "pet" | "fixture">;

/** All that can be tapped, above every drawing. */
function CabinButtons({ gifts, near, pet, fixture }: CabinButtonsProps): ReactNode {
  const places = { gifts, shown: spotIn(near) };
  const isArranging = near === "arrange";
  return (
    <>
      <OnWall wall="leftWall" view={undefined}>
        <PlaceButtons {...places} on="leftWall" />
      </OnWall>
      <OnWall wall="rightWall" view={undefined}>
        <PlaceButtons {...places} on="rightWall" />
      </OnWall>
      <div className="room-rest">
        {!isArranging && (
          <>
            <button
              type="button"
              className="room-spot ship-fixture"
              data-thing="fixture"
              aria-label={fixture.label}
              onClick={(event) => {
                event.stopPropagation(); // a tap beside it puts back what is near
                fixture.onTouch();
              }}
            >
              <span className="room-light" />
            </button>
            <PetButton {...pet} />
          </>
        )}
        <PlaceButtons {...places} on="floor" />
      </div>
    </>
  );
}
