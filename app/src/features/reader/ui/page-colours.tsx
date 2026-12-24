// The page colours of the sheet "Text", each as a small page with its name on it: four of ours, and the pair of the reader.
import type { ModuleContext } from "@app/core/contracts";
import { type ReactNode, useId, useSyncExternalStore } from "react";
import { openScreen, useBookId } from "../../../shell/layers/index.ts";
import {
  followLook,
  Icon,
  PAGE_COLOURS,
  type PageColour,
  pageColourFor,
  paintedWith,
  type ShownColour,
} from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useOwnPair } from "../own-pair.ts";
import { type ReaderKey, readerWords } from "../words.ts";

const NAMES: Readonly<Record<PageColour, ReaderKey>> = {
  paper: "colour.paper",
  sepia: "colour.sepia",
  graphite: "colour.graphite",
  night: "colour.night",
};

/** How a letter looks on the page. It is a drawing here and not a word. */
const LETTERS = "Aa";

interface PageColoursProps {
  readonly context: ModuleContext;
  /** As it is stored. `undefined`: the colour follows the look. */
  readonly chosen: string | undefined;
  readonly onChoose: (colour: string) => void;
}

/** Shows the colours and marks the one that the page has now. */
export function PageColours({ context, chosen, onChoose }: PageColoursProps): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  const { pair } = useOwnPair(context);
  const bookId = useBookId();
  // Without a choice another look brings another colour.
  const now = useSyncExternalStore(followLook, () => pageColourFor(chosen));
  const openPicker = (): void => {
    openScreen("sheet.own-colours", bookId === undefined ? {} : { bookId });
  };
  const swatch = (colour: ShownColour, name: ReaderKey): ReactNode => (
    <button
      key={name}
      type="button"
      className="reader-colour"
      aria-pressed={colour === now}
      onClick={() => {
        onChoose(colour);
      }}
    >
      <span className="reader-colour-page" aria-hidden="true" ref={paintedWith(colour)}>
        {LETTERS}
      </span>
      {say(name)}
    </button>
  );
  return (
    <div role="group" aria-labelledby={nameId}>
      <div className="reader-colours-head">
        <span id={nameId} className="reader-row-name">
          {say("text.colours")}
        </span>
        {pair && (
          <button type="button" className="reader-quiet" onClick={openPicker}>
            {say("own.change")}
          </button>
        )}
      </div>
      <div className="reader-colours">
        {PAGE_COLOURS.map((colour) => swatch(colour, NAMES[colour]))}
        {pair ? (
          swatch(pair, "own.short")
        ) : (
          <button type="button" className="reader-colour" onClick={openPicker}>
            <span className="reader-colour-page" data-is-empty>
              <Icon name="add" />
            </span>
            {say("own.short")}
          </button>
        )}
      </div>
    </div>
  );
}
