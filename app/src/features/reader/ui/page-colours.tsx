// The four page colours of the sheet "Text", each as a small page with its name on it.
import { type ReactNode, useSyncExternalStore } from "react";
import {
  followLook,
  PAGE_COLOURS,
  type PageColour,
  pageColourFor,
} from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type ReaderKey, readerWords } from "../words.ts";

const NAMES: Readonly<Record<PageColour, ReaderKey>> = {
  paper: "colour.paper",
  sepia: "colour.sepia",
  graphite: "colour.graphite",
  night: "colour.night",
};

interface PageColoursProps {
  /** As it is stored. `undefined`: the colour follows the look. */
  readonly chosen: string | undefined;
  readonly onChoose: (colour: PageColour) => void;
}

/** Shows the colours and marks the one that the page has now. */
export function PageColours({ chosen, onChoose }: PageColoursProps): ReactNode {
  const say = useWords(readerWords);
  // Without a choice another look brings another colour.
  const now = useSyncExternalStore(followLook, () => pageColourFor(chosen));
  return (
    <div className="reader-colours" role="group" aria-label={say("text.colours")}>
      {PAGE_COLOURS.map((colour) => (
        <button
          key={colour}
          type="button"
          className="reader-colour"
          data-page-colour={colour}
          aria-pressed={colour === now}
          onClick={() => {
            onChoose(colour);
          }}
        >
          {say(NAMES[colour])}
        </button>
      ))}
    </div>
  );
}
