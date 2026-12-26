// What the hedgehog does over the shelf: it greets whoever opens the app, opens each text that is taken off the shelf, puts each back
// that is closed, and carries off what is removed. With the recordings it does something else (../listening/recording-flights.tsx).
// And it celebrates what was reached meanwhile.
import type { Mood } from "@app/core/companion";
import { recordingsExpected } from "../../../shell/motion/index.ts";
import { lazy, type ReactNode, Suspense, useEffect, useState } from "react";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { drawingOf } from "../drawing.ts";
import { Feasts } from "../feasts/feasts.tsx";
import { Greeter } from "../greeting/greeter.tsx";
import { areWingsReady, Wings } from "../wings/wings.tsx";
import { Closer } from "./closer.tsx";
import { Opener } from "./opener.tsx";
import { OpeningScene } from "./opening-scene.tsx";
import { type CarriedBook, playCarrying } from "./play-carrying.ts";
import { type ClosedPage, playClosing } from "./play-closing.ts";
import { playOpening } from "./play-opening.ts";

/** The hedgehog as it is just now. */
export interface FlightsProps extends FigureProps {
  readonly mood: Mood;
  readonly level: number;
}

const RecordingFlights = lazy(() =>
  recordingsExpected
    .then(() => import("../listening/recording-flights.tsx"))
    .then(
      (file) => ({ default: file.RecordingFlights }),
      // Without a connection and never fetched before: a recording opens by itself, and the next start tries again.
      () => ({ default: () => null }),
    ),
);

/** Fetches the door of the room. When that fails nothing is lost: the door asks for it itself. */
async function fetchAhead(): Promise<void> {
  if (!navigator.onLine) return;
  try {
    const { fetchBurrow } = await import("../entering/burrow-ahead.ts");
    fetchBurrow();
  } catch {
    return;
  }
}

/** Shows all of it, for as long as this is there. */
export function BookFlights({ mood, level, ...figure }: FlightsProps): ReactNode {
  const [isGreeting, setIsGreeting] = useState(false);
  useEffect(() => {
    void fetchAhead();
  }, []);
  return (
    <>
      <Wings>
        <Figure {...figure} />
        <Paws />
        <image href={drawingOf(figure.age, "curled")} />
      </Wings>
      <Opener isFor={({ target }) => target !== undefined && areWingsReady()} play={playOpening}>
        {/* When nobody has read for long, it comes as a ball, and unrolls. */}
        {(ref) => <OpeningScene ref={ref} hasBall={mood === "curled"} {...figure} />}
      </Opener>
      <Closer
        isFor={(closed): closed is ClosedPage => "paper" in closed.lastSeen && areWingsReady()}
        play={playClosing}
      >
        {(ref) => <OpeningScene ref={ref} hasBall hasTrophy {...figure} />}
      </Closer>
      <Closer
        isFor={(closed): closed is CarriedBook => "carried" in closed.lastSeen && areWingsReady()}
        play={playCarrying}
      >
        {(ref) => <OpeningScene ref={ref} {...figure} />}
      </Closer>
      <Suspense>
        <RecordingFlights mood={mood} {...figure} />
      </Suspense>
      <Greeter onChange={setIsGreeting} {...figure} />
      <Feasts level={level} hasGoal={mood === "proud"} isWaiting={isGreeting} {...figure} />
    </>
  );
}
