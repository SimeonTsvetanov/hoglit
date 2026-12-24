// The three bands that show once where a tap does something. They let every tap through to the page.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { readerWords } from "../words.ts";
import "./tap-bands.css";

/** Draws the bands over the page, as wide as the parts of it in `choose-turn.ts`. */
export function TapBands({ isShown }: { readonly isShown: boolean }): ReactNode {
  const say = useWords(readerWords);
  return (
    // There from the start, and empty: a screen reader only speaks of what changes in a place that it knows already.
    <div className="reader-bands" role="status">
      {isShown && (
        <>
          <p className="reader-heard">{say("hint.title")}</p>
          <p className="reader-band">
            <span>{say("hint.back")}</span>
          </p>
          <p className="reader-band">
            <span>{say("bars")}</span>
          </p>
          <p className="reader-band">
            <span>{say("hint.forward")}</span>
          </p>
        </>
      )}
    </div>
  );
}
