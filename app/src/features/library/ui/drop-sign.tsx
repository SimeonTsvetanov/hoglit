// The sign that something can be dropped now.
import { type ReactNode, useEffect, useRef } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { libraryWords } from "../words.ts";
import "./drop-sign.css";

/** Lies over the whole window, also over another screen, while the reader holds files over it. */
export function DropSign({ isShown }: { readonly isShown: boolean }): ReactNode {
  const say = useWords(libraryWords);
  const sign = useRef<HTMLDivElement>(null);
  useEffect(() => {
    sign.current?.togglePopover(isShown);
  }, [isShown]);
  return (
    <div ref={sign} popover="manual" className="library-drop-sign">
      <p className="library-drop-words">{say("shelf.dropHere")}</p>
    </div>
  );
}
