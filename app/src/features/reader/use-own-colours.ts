// The two tones in the picker: seen in its sample at once, and on the pages of the book as soon as the thumb rests.
import type { Failure, ModuleContext } from "@app/core/contracts";
import {
  colourOf,
  idOfPair,
  type OwnPageColours,
  type PageTones,
  readHex,
  type ReadingSettings,
  toneOf,
  writeHex,
} from "@app/core/library";
import { useEffect, useRef, useState } from "react";
import { keepOwnPair } from "./keep-own-pair.ts";

/** So long the thumb rests before the pages are laid out and the choice is written, in milliseconds. Ours. */
const REST_MS = 150;

/** What the picker shows, and how it changes that. */
interface OwnColoursInUse {
  readonly tones: PageTones;
  /** The two colours that the tones make. */
  readonly pair: OwnPageColours;
  readonly change: (tones: PageTones) => void;
  /** Why the pair will not be there the next time. */
  readonly failure: Failure | undefined;
}

const pairOfTones = ({ text, paper }: PageTones): OwnPageColours => ({
  text: writeHex(colourOf(text)),
  paper: writeHex(colourOf(paper)),
});

/**
 * Holds the pair that the reader is mixing, and writes it once his thumb rests.
 *
 * @param start - The pair to begin with. Nothing is written before it is changed.
 */
export function useOwnColours(
  context: ModuleContext,
  start: OwnPageColours,
  choose: (change: ReadingSettings) => void,
): OwnColoursInUse {
  const [tones, setTones] = useState<PageTones>(() => ({
    text: toneOf(readHex(start.text)),
    paper: toneOf(readHex(start.paper)),
  }));
  const [failure, setFailure] = useState<Failure>();
  /** What has still to be written, and the clock that will do it. */
  const waiting = useRef<{ readonly timer: number; readonly write: () => void }>(undefined);
  useEffect(
    () => () => {
      // Closed before the thumb had rested: the last colour counts all the same.
      if (waiting.current === undefined) return;
      clearTimeout(waiting.current.timer);
      waiting.current.write();
    },
    [],
  );
  const change = (next: PageTones): void => {
    setTones(next);
    const write = (): void => {
      waiting.current = undefined;
      const pair = pairOfTones(next);
      choose({ pageColour: idOfPair(pair) });
      void keepOwnPair(context, pair).then((kept) => {
        setFailure(kept.ok ? undefined : kept.error);
      });
    };
    clearTimeout(waiting.current?.timer);
    waiting.current = { timer: window.setTimeout(write, REST_MS), write };
  };
  return { tones, pair: pairOfTones(tones), change, failure };
}
