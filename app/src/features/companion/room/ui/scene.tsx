// The whole room: the floor from edge to edge of the page, two walls, what stands on the floor, and the light over it. It
// holds no text.
import { ageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import { isWall, type NearPlace, type Thing } from "../places.ts";
import { ROOM_COLOURS } from "../room-colours.ts";
import type { RoomFacts } from "../room-facts.ts";
import { Sunbeam } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";
import { BeforeHedgehog, BehindHedgehog, Hedgehog } from "./floor.tsx";
import { placeBy } from "./place-by.ts";
import { Spots } from "./spots.tsx";
import type { RoomTime } from "./use-room-light.ts";
import { LeftWall, RightWall } from "./walls.tsx";

const ROOM = "0 0 390 844";

interface SceneProps {
  readonly view: RoomView;
  /** What is near, if anything is. */
  readonly near: NearPlace | undefined;
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly nameOf: (thing: Thing) => string;
  readonly onTouch: (place: NearPlace) => void;
  /** The hedgehog: how a screen reader calls it, how often it was petted, and what happens then. */
  readonly pet: { readonly label: string; readonly count: number; readonly onPet: () => void };
}

/** Draws the room. Whatever leads somewhere is a button. */
export function Scene({ view, near, facts, time, nameOf, onTouch, pet }: SceneProps): ReactNode {
  const { darkness, lamps, beam } = time.light;
  const { x, y, scale } = view.room;
  const wall = { view: view.wall, facts, time };
  const isTurned = view.wall !== undefined;
  return (
    <div
      ref={placeBy({
        "--room-x": `${String(x)}px`,
        "--room-y": `${String(y)}px`,
        "--room-scale": scale,
        // How large a pixel of a button is on the screen, for a ring that is everywhere as strong.
        "--room-seen": (view.wall?.scale ?? 1) * scale,
        "--room-light": ROOM_COLOURS.light,
        "--room-glow": ROOM_COLOURS.goldLight,
        "--room-shade": ROOM_COLOURS.shade,
      })}
      className="room-camera"
      data-turned={isTurned}
      // What can be tapped shows it. The one thing that is near has its words instead.
      data-lights={near === undefined || isWall(near)}
    >
      <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
        <Shade darkness={darkness}>
          <Picture of="ground" />
        </Shade>
        <Sunbeam colour={beam} darkness={darkness} />
      </svg>
      <LeftWall {...wall} />
      <RightWall {...wall} />
      <div className="room-rest">
        <BehindHedgehog darkness={darkness} facts={facts} />
        <Hedgehog age={ageOf(facts.growth.level)} mood={facts.day.mood} pets={pet.count} />
        <BeforeHedgehog darkness={darkness} facts={facts} />
        <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
          <Picture of="string" />
          <g opacity={lamps}>
            <Picture of="lit" />
          </g>
        </svg>
      </div>
      <Spots
        view={view.wall}
        nameOf={nameOf}
        onTouch={onTouch}
        hasBed={facts.toHear !== undefined}
        hedgehog={
          <button
            type="button"
            className="room-spot room-spot--hedgehog"
            aria-label={pet.label}
            onClick={pet.onPet}
          />
        }
      />
    </div>
  );
}
