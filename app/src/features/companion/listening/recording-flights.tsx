// What the hedgehog does with the recordings of the shelf: it starts each that is taken off it, puts each back whose player is closed, and
// listens in its boat to the one that plays on. Fetched with the first recording.
import type { ReactNode } from "react";
import type { FlightsProps } from "../opening/book-flights.tsx";
import { Closer } from "../opening/closer.tsx";
import { Opener } from "../opening/opener.tsx";
import { BoatListener } from "./boat-listener.tsx";
import { ListeningScene } from "./listening-scene.tsx";
import { playStarting } from "./play-starting.ts";
import { type ClosedPlayer, playStopping } from "./play-stopping.ts";

/** Shows all three, for as long as this is there. */
export function RecordingFlights({ mood, ...figure }: Omit<FlightsProps, "level">): ReactNode {
  return (
    <>
      <Opener isFor={({ target }) => target === undefined} play={playStarting}>
        {(ref) => <ListeningScene ref={ref} {...figure} />}
      </Opener>
      <Closer
        isFor={(closed): closed is ClosedPlayer => "isPlaying" in closed.lastSeen}
        play={playStopping}
      >
        {(ref) => <ListeningScene ref={ref} hasTrophy {...figure} />}
      </Closer>
      <BoatListener age={figure.age} mood={mood} />
    </>
  );
}
