// What stands on the floor of the room, in three layers: behind the hedgehog, the hedgehog itself, and before it.
import { ageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { Hedgehog } from "../../ui/hedgehog.tsx";
import { hasStep } from "../../ui/day-bar.tsx";
import type { GiftPlace } from "../gift-places.ts";
import type { RoomFacts } from "../room-facts.ts";
import { Jar } from "../../finds/jar.tsx";
import { Lighthouse } from "./drawings/lighthouse.tsx";
import { Hearts } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";
import { GiftsInPlace, type GiftsProps } from "./gifts-in-place.tsx";

const ROOM = "0 0 390 844";

interface FloorProps extends GiftsProps {
  readonly facts: RoomFacts;
}

const RUG: readonly GiftPlace[] = ["rug"];
const BEHIND: readonly GiftPlace[] = ["bookcase-1", "bookcase-3", "bookcase-2", "desk"];
const BEFORE: readonly GiftPlace[] = ["floor", "floor-2"];

/** Everything behind the hedgehog: the rug, the desk with the book that is being read, the bed and the lamps. */
export function BehindHedgehog({ light, facts, placed }: FloorProps): ReactNode {
  const { darkness } = light;
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      {placed.has("rug") ? (
        <GiftsInPlace placed={placed} places={RUG} light={light} />
      ) : (
        <Shade darkness={darkness}>
          <Picture of="rug" />
        </Shade>
      )}
      <Shade darkness={darkness}>
        <Picture of="behind" />
        <Picture of={facts.toRead === undefined ? "closedBook" : "openBook"} />
      </Shade>
      {/* The lamps light themselves. */}
      <Shade darkness={darkness * 0.35}>
        <Picture of="lamps" />
      </Shade>
      <GiftsInPlace placed={placed} places={BEHIND} light={light} />
    </svg>
  );
}

/** Everything before the hedgehog: the box, the gramophone, the jar with finds and the lighthouse. */
export function BeforeHedgehog({ light, facts, placed }: FloorProps): ReactNode {
  const { darkness } = light;
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      <Shade darkness={darkness * 0.8}>
        <Picture of="front" />
        <Jar newest={facts.finds.newest} />
      </Shade>
      {/* A light of its own, as the lamps. */}
      <Shade darkness={darkness * 0.45}>
        <Lighthouse floors={facts.month.steps} isLit={hasStep(facts.day)} />
      </Shade>
      <GiftsInPlace placed={placed} places={BEFORE} light={light} />
    </svg>
  );
}

interface HedgehogOnRugProps {
  readonly facts: RoomFacts;
  /** How often it was petted: each time it hops anew. */
  readonly pets: number;
}

/** The hedgehog on its rug. It hops when it is petted. */
export function HedgehogOnRug({ facts, pets }: HedgehogOnRugProps): ReactNode {
  return (
    <>
      {/* Two boxes, one in the other: the outer one breathes, the inner one hops and lands. A phone moves a box by itself only
          while nothing else moves that same box. */}
      <span
        key={pets} // a new one hops
        className={pets > 0 ? "room-seat room-seat--hops" : "room-seat"}
      >
        <Hedgehog
          className="room-hedgehog"
          age={ageOf(facts.growth.level)}
          mood={facts.day.mood}
          chosen={facts.clothes.chosen}
        />
      </span>
      {/* The hearts rise as a box around their drawing, which a phone moves by itself. */}
      {pets > 0 && (
        <span key={`hearts-${String(pets)}`} className="room-hearts" aria-hidden="true">
          <svg viewBox="0 0 100 60">
            <Hearts />
          </svg>
        </span>
      )}
    </>
  );
}
