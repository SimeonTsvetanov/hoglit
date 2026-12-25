// What stands on the floor of the room, in three layers: behind the hedgehog, the hedgehog itself, and before it.
import type { Age, Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import { drawingOf } from "../../drawing.ts";
import { hasStep } from "../../ui/day-bar.tsx";
import type { RoomFacts } from "../room-facts.ts";
import { Lighthouse } from "./drawings/lighthouse.tsx";
import { Hearts } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";

const ROOM = "0 0 390 844";

interface FloorProps {
  readonly darkness: number;
  readonly facts: RoomFacts;
}

/** Everything behind the hedgehog: the rug, the desk with the book that is being read, the bed and the lamps. */
export function BehindHedgehog({ darkness, facts }: FloorProps): ReactNode {
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      <Shade darkness={darkness}>
        <Picture of="behind" />
        <Picture of={facts.toRead === undefined ? "closedBook" : "openBook"} />
      </Shade>
      {/* The lamps light themselves. */}
      <Shade darkness={darkness * 0.35}>
        <Picture of="lamps" />
      </Shade>
    </svg>
  );
}

/** Everything before the hedgehog: the box, the gramophone, a pile of books and the lighthouse. */
export function BeforeHedgehog({ darkness, facts }: FloorProps): ReactNode {
  return (
    <svg className="room-drawing" viewBox={ROOM} aria-hidden="true">
      <Shade darkness={darkness * 0.8}>
        <Picture of="front" />
      </Shade>
      {/* A light of its own, as the lamps. */}
      <Shade darkness={darkness * 0.45}>
        <Lighthouse floors={facts.month.steps} isLit={hasStep(facts.day)} />
      </Shade>
    </svg>
  );
}

interface HedgehogProps {
  readonly age: Age;
  readonly mood: Mood;
  /** How often it was petted: each time it hops anew. */
  readonly pets: number;
}

/** The hedgehog on its rug. It hops when it is petted. */
export function Hedgehog({ age, mood, pets }: HedgehogProps): ReactNode {
  return (
    <>
      <img
        key={pets} // a new one hops
        className="room-hedgehog"
        data-hops={pets > 0}
        src={drawingOf(age, mood)}
        alt=""
      />
      {pets > 0 && (
        <svg
          key={`hearts-${String(pets)}`}
          className="room-hearts"
          viewBox="0 0 100 60"
          aria-hidden="true"
        >
          <Hearts />
        </svg>
      )}
    </>
  );
}
