// The first place on the shelf: a cover among the covers. An open book lies on its hills, and out of it rises a sun with a plus.
import type { ReactNode, Ref } from "react";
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
        <Sun />
      </span>
      <span className="library-caption">{say("shelf.add")}</span>
    </button>
  );
}

/** The sun of a drawing as wide as 120 and as high as 180, the shape of every cover. The evening lies behind it (add-tile.css). */
function Sun(): ReactNode {
  return (
    <svg className="library-add-sun" viewBox="0 0 120 180" aria-hidden="true">
      <circle className="library-add-glow" cx="62" cy="86" r="42" />
      <circle className="library-add-disc" cx="62" cy="86" r="29" />
      <path className="library-add-plus" d="M62 73v26M49 86h26" />
    </svg>
  );
}
