// What was collected, side by side: the finds from the sea and the guests of the room, each with its name, how often it has come,
// and its story.
import type { ReactNode } from "react";
import "./tile-grid.css";

/** One of them, with its texts as they are said. */
export interface TileFacts {
  readonly code: string;
  readonly picture: ReactNode;
  readonly isFound: boolean;
  /** Its name, or for one that has not come yet that it is still a secret. */
  readonly name: string;
  readonly story?: string | undefined;
  /** How often it has come: as it is written, and as it is read out. Missing for once. */
  readonly often?: { readonly written: string; readonly said: string } | undefined;
}

interface TileGridProps {
  readonly tiles: readonly TileFacts[];
  /** Whether they tell their stories. They are wider then. */
  readonly isWide?: boolean;
}

/** Draws them in their order. */
export function TileGrid({ tiles, isWide = false }: TileGridProps): ReactNode {
  return (
    <ul className="tile-grid" data-wide={isWide || undefined}>
      {tiles.map(({ code, picture, isFound, name, story, often }) => (
        <li key={code} className="tile" data-found={isFound}>
          {picture}
          <span className={isFound ? undefined : "tile-secret"}>{name}</span>
          {story !== undefined && <small>{story}</small>}
          {often && (
            <span className="tile-times" role="img" aria-label={often.said}>
              {often.written}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
