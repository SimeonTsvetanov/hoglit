// What the boat has brought lies on it, closed, until the reader takes it. A tap opens it.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { companionWords } from "../words.ts";
import "./find-aboard.css";

/** Draws a closed shell on the boat of the shelf. */
export function FindAboard(): ReactNode {
  const say = useWords(companionWords);
  return (
    <button
      type="button"
      className="companion-find"
      aria-label={say("hero.find")}
      onClick={() => {
        openScreen("sheet.finds");
      }}
    >
      {/* The box hops, not the drawing: a phone moves a box without drawing it anew. */}
      <span className="companion-find-picture">
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path className="companion-find-shell" d="M4 28Q6 7 24 6t20 22Q36 42 24 42T4 28z" />
          <path
            className="companion-find-lines"
            d="M4 28q20 9 40 0M24 32V11M16 31l-4-16M32 31l4-16"
          />
        </svg>
      </span>
    </button>
  );
}
