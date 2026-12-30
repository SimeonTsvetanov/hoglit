// The last place among the wishes: a book of paper, of which only the title is known.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./paper-tile.css";

/** An empty cover that asks for a title. */
export function PaperTile(): ReactNode {
  const say = useWords(libraryWords);
  return (
    <li className="library-place">
      <button
        type="button"
        className="library-cover-button library-paper"
        aria-haspopup="dialog"
        onClick={() => {
          openScreen("sheet.wishes");
        }}
      >
        <Icon name="add" />
        <span>{say("plank.paper")}</span>
      </button>
    </li>
  );
}
