// The way to "What shall I read now?" on the shelf: the hedgehog, and what it offers.
import type { ReactNode } from "react";
import { openScreen, Seeker } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./pick-button.css";

/** Lets the hedgehog choose. */
export function PickButton(): ReactNode {
  const say = useWords(libraryWords);
  return (
    <div className="library-pick">
      <Seeker doing="waiting" lookedFor="" />
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          openScreen("sheet.pick-book");
        }}
      >
        <strong>{say("pick.open")}</strong>
        <span>{say("pick.lead")}</span>
      </button>
    </div>
  );
}
