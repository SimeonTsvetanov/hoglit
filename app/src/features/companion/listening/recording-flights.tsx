// What the hedgehog does with the recordings of the shelf: it brings each that is taken off it, puts each back whose player is closed, and
// listens in its boat to the one that plays on. Fetched with the first recording.
import type { ReactNode } from "react";
import type { FlightsProps } from "../opening/book-flights.tsx";
import { Closer } from "../opening/closer.tsx";
import { Opener } from "../opening/opener.tsx";
import { BoatListener } from "./boat-listener.tsx";
import { areWingsReady, Wings } from "../wings/wings.tsx";
import { HEADPHONES, ListeningScene } from "./listening-scene.tsx";
import { playPuttingOn } from "./play-putting-on.ts";
import { type ClosedPlayer, playTakingOff } from "./play-taking-off.ts";

/** Shows all three, for as long as this is there. */
export function RecordingFlights({ mood, ...figure }: Omit<FlightsProps, "level">): ReactNode {
  return (
    <>
      <Wings>
        <use href={HEADPHONES} />
      </Wings>
      <Opener isFor={({ target }) => target === undefined && areWingsReady()} play={playPuttingOn}>
        {(ref) => <ListeningScene ref={ref} {...figure} />}
      </Opener>
      <Closer
        isFor={(closed): closed is ClosedPlayer =>
          "isPlaying" in closed.lastSeen && areWingsReady()
        }
        play={playTakingOff}
      >
        {(ref) => <ListeningScene ref={ref} hasTrophy {...figure} />}
      </Closer>
      <BoatListener age={figure.age} mood={mood} />
    </>
  );
}
