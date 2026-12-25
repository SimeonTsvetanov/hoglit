// Finds side by side, each with its name, how often it has come, and a treasure with its book.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { findWords } from "../words.ts";
import type { CollectedFind } from "./collection.ts";
import { FindIcon } from "./find-icon.tsx";
import { FIND_NAMES, storyOf } from "./find-names.ts";
import "./find-grid.css";

interface FindGridProps {
  readonly finds: readonly CollectedFind[];
  /** Whether each says its line. Its tiles are wider then. */
  readonly tellsStories?: boolean;
}

/** Draws the finds in their order. Those that were not found yet keep their name for themselves. */
export function FindGrid({ finds, tellsStories = false }: FindGridProps): ReactNode {
  return (
    <ul className="find-grid" data-wide={tellsStories || undefined}>
      {finds.map((find) => (
        <Tile key={find.code} find={find} tellsStory={tellsStories} />
      ))}
    </ul>
  );
}

interface TileProps {
  readonly find: CollectedFind;
  readonly tellsStory: boolean;
}

function Tile({ find: { code, times }, tellsStory }: TileProps): ReactNode {
  const say = useWords(findWords);
  const isFound = times > 0;
  const story = tellsStory && isFound ? storyOf(code) : undefined;
  const name = say(FIND_NAMES[code]);
  return (
    <li className="find-tile" data-found={isFound}>
      <FindIcon of={code} isFound={isFound} />
      {isFound ? (
        <span>{name}</span>
      ) : (
        <span className="find-tile-secret">{say("tile.notYet")}</span>
      )}
      {story && <small>{say(story)}</small>}
      {times > 1 && (
        <span
          className="find-tile-times"
          role="img"
          aria-label={fillText(say("tile.times"), { name, count: String(times) })}
        >
          {fillText(say("tile.often"), { count: String(times) })}
        </span>
      )}
    </li>
  );
}
