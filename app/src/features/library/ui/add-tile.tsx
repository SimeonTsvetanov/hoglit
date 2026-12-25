// The first place on the shelf: an empty book with a plus, which waits for the next one.
import type { ReactNode, Ref } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./add-tile.css";

interface AddTileProps {
  readonly ref: Ref<HTMLButtonElement>;
  /** Opens the file window. */
  readonly onPick: () => void;
}

/** Draws a button in the form of a book. Its holder says how wide it is, as for every other cover. */
export function AddTile({ ref, onPick }: AddTileProps): ReactNode {
  const say = useWords(libraryWords);
  return (
    <button ref={ref} type="button" className="library-cover-button library-add" onClick={onPick}>
      <span className="library-cover library-add-cover">
        <Icon name="add" />
      </span>
      <span className="library-caption">{say("shelf.add")}</span>
    </button>
  );
}
