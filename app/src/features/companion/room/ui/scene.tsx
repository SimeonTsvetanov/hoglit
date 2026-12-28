// The whole room: the floor from edge to edge of the page, two walls, what stands on the floor, and the light over it. It
// holds no text.
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import { type NearPlace, spotIn } from "../near-place.ts";
import { isWall, type Thing } from "../places.ts";
import { ROOM_COLOURS } from "../room-colours.ts";
import type { RoomFacts } from "../room-facts.ts";
import { Sunbeam } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";
import { WallsAbove } from "./drawings/walls-above.tsx";
import { BeforeHedgehog, BehindHedgehog, HedgehogOnRug } from "./floor.tsx";
import { placeBy } from "./place-by.ts";
import { Garland, type GiftsProps } from "./gifts-in-place.tsx";
import { Spots } from "./spots.tsx";
import type { Gifts } from "./use-gifts.ts";
import type { RoomTime } from "./use-room-light.ts";
import { LeftWall, RightWall } from "./walls.tsx";

const ROOM = "0 0 390 844";
/** The walls above the picture, in the colours of ../pictures/room-left-wall.svg and room-right-wall.svg. */
const ABOVE = {
  left: { wall: "#FFE6CB", wall2: "#FFDDBB", line: "#F0BE92" },
  right: { wall: "#FFDBB9", wall2: "#FFD0A8", line: "#E9AE80" },
  beam: "#C97A52",
  beamLight: ROOM_COLOURS.light,
} as const;

/** The colours of what shines on a thing that can be tapped. */
export const LIGHT_ON_THINGS = {
  "--room-light": ROOM_COLOURS.light,
  "--room-glow": ROOM_COLOURS.goldLight,
  "--room-shade": ROOM_COLOURS.shade,
  "--room-ink": ROOM_COLOURS.ink,
} as const;

/** How a screen reader calls it, and what a tap does. */
export interface PetButtonProps {
  readonly label: string;
  readonly onPet: () => void;
}

interface SceneProps {
  readonly view: RoomView;
  /** What of the picture is drawn: ./use-cut.ts. */
  readonly cut: string;
  /** What is near, if anything is. */
  readonly near: NearPlace | undefined;
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly gifts: Gifts;
  readonly nameOf: (thing: Thing) => string;
  readonly onTouch: (place: NearPlace) => void;
  /** The hedgehog: how a screen reader calls it, how often it was petted, and what happens then. */
  readonly pet: PetButtonProps & { readonly count: number };
}

/** Draws the room. Whatever leads somewhere is a button. */
export function Scene({
  view,
  cut,
  near,
  facts,
  time,
  gifts,
  nameOf,
  onTouch,
  pet,
}: SceneProps): ReactNode {
  const { darkness, beam } = time.light;
  const { x, y, scale } = view.room;
  const { placed } = gifts.arrangement;
  const wall = { view: view.wall, facts, time, placed };
  const floor = { light: time.light, facts, placed };
  const isTurned = view.wall !== undefined;
  return (
    <div
      ref={placeBy({
        "--room-x": `${String(x)}px`,
        "--room-y": `${String(y)}px`,
        "--room-scale": scale,
        "--room-cut": cut,
        // How large a pixel of a button is on the screen, for a ring that is everywhere as strong.
        "--room-seen": (view.wall?.scale ?? 1) * scale,
        ...LIGHT_ON_THINGS,
      })}
      className="room-camera"
      data-turned={isTurned}
      // What can be tapped shows it. The one thing that is near has its words instead.
      data-lights={near === undefined || (near !== "arrange" && isWall(near))}
    >
      <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
        <Shade darkness={darkness}>
          <WallsAbove {...ABOVE} />
          <Picture of="ground" />
        </Shade>
        <Sunbeam colour={beam} darkness={darkness} />
      </svg>
      <LeftWall {...wall} />
      <RightWall {...wall} />
      <div className="room-rest">
        <Aside darkness={darkness} />
        <BehindHedgehog {...floor} />
        <HedgehogOnRug facts={facts} pets={pet.count} />
        <BeforeHedgehog {...floor} />
        <Lights placed={placed} light={time.light} />
      </div>
      <Spots
        view={view.wall}
        gifts={gifts}
        shown={spotIn(near)}
        isArranging={near === "arrange"}
        nameOf={nameOf}
        onTouch={onTouch}
        hedgehog={<PetButton {...pet} />}
      />
    </div>
  );
}

/** What only a wide page shows, beside the bookcase and the bed. */
function Aside({ darkness }: { readonly darkness: number }): ReactNode {
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      <Shade darkness={darkness}>
        <Picture of="aside" />
      </Shade>
    </svg>
  );
}

/** The button over the hedgehog. */
export function PetButton({ label, onPet }: PetButtonProps): ReactNode {
  return (
    <button
      type="button"
      className="room-spot room-spot--hedgehog"
      aria-label={label}
      onClick={onPet}
    />
  );
}

/** What is before everything else: the garland, and all that shines when it is dark. */
function Lights(props: GiftsProps): ReactNode {
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      <Garland {...props} />
      <g opacity={props.light.lamps}>
        <Picture of="lit" />
      </g>
    </svg>
  );
}
