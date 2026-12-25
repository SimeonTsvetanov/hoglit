// The four colours of a highlight, as round buttons in one group.
import { HIGHLIGHT_COLOURS, type HighlightColour } from "@app/core/library";
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { colouredWith } from "../swatch.ts";
import { notesWords } from "../words.ts";
import "./colour-choice.css";

const NAMES = {
  yellow: "colour.yellow",
  green: "colour.green",
  blue: "colour.blue",
  pink: "colour.pink",
} as const satisfies Readonly<Record<HighlightColour, string>>;

interface ColourChoiceProps {
  /** The code of the one that holds. Missing while nothing is highlighted yet. */
  readonly chosen?: string | undefined;
  readonly onChoose: (colour: HighlightColour) => void;
}

/** Draws them. The one that holds has a tick, for whoever cannot tell the colours apart. */
export function ColourChoice({ chosen, onChoose }: ColourChoiceProps): ReactNode {
  const say = useWords(notesWords);
  return (
    <div className="notes-colours" role="group" aria-label={say("colour")}>
      {HIGHLIGHT_COLOURS.map((colour) => (
        <button
          key={colour}
          type="button"
          className="notes-colour"
          ref={colouredWith(colour)}
          aria-label={say(NAMES[colour])}
          aria-pressed={colour === chosen}
          title={say(NAMES[colour])}
          onClick={() => {
            onChoose(colour);
          }}
        >
          {colour === chosen && <Icon name="tick" />}
        </button>
      ))}
    </div>
  );
}
