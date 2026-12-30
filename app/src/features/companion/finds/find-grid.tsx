// Finds side by side, each with its name, how often it has come, and a treasure with its book.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { TileGrid } from "../ui/tile-grid.tsx";
import { findWords } from "../later-words.ts";
import type { CollectedFind } from "./collection.ts";
import { FindIcon } from "./find-icon.tsx";
import { FIND_NAMES, storyOf } from "./find-names.ts";

interface FindGridProps {
  readonly finds: readonly CollectedFind[];
  /** Whether each says its line. Its tiles are wider then. */
  readonly tellsStories?: boolean;
}

/** Draws the finds in their order. Those that were not found yet keep their name for themselves. */
export function FindGrid({ finds, tellsStories = false }: FindGridProps): ReactNode {
  const say = useWords(findWords);
  const tiles = finds.map(({ code, times }) => {
    const isFound = times > 0;
    const name = say(FIND_NAMES[code]);
    const story = tellsStories && isFound ? storyOf(code) : undefined;
    const count = String(times);
    return {
      code,
      picture: <FindIcon of={code} isFound={isFound} />,
      isFound,
      name: isFound ? name : say("tile.notYet"),
      story: story && say(story),
      often:
        times > 1
          ? {
              written: fillText(say("tile.often"), { count }),
              said: fillText(say("tile.times"), { name, count }),
            }
          : undefined,
    };
  });
  return <TileGrid tiles={tiles} isWide={tellsStories} />;
}
