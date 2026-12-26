// What is seen with a book that was read or heard to its end, out of sight until trophy.ts lifts it.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { companionWords } from "../words.ts";
import { Sparks } from "./sparks.tsx";

interface TrophyWordsProps {
  readonly of: "feast.read" | "feast.heard";
}

/** Draws the sparks and the words. The shelf says the same below the cover, for whoever hears it. */
export function TrophyWords({ of }: TrophyWordsProps): ReactNode {
  const say = useWords(companionWords);
  return (
    <>
      <Sparks />
      <p className="feast-words" data-hidden="">
        {say(of)}
      </p>
    </>
  );
}
