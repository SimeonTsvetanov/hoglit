// The frame of a sheet: a panel at the lower edge of its page, over which what it is about can still be seen.
import { type ReactNode, useId } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { useFrame } from "../use-frame.ts";
import { layersWords } from "../words.ts";

interface SheetProps {
  /** The heading. A screen reader says it when the sheet opens. */
  readonly title: string;
  readonly children: ReactNode;
}

/**
 * Draws a sheet. It belongs to a screen of the layer `sheet`. On one page it takes at most two thirds of the height, so that
 * the reader sees what changes above it; where that is too little, its content scrolls. On two pages it has the right one for
 * itself.
 *
 * Close, Back, Escape and a tap beside it all close it. What is chosen in it holds at once, so it has no "Save".
 *
 * @example
 * // "sheet.notes" in the slots of the module, opened with openScreen("sheet.notes", { bookId }).
 * export function NotesSheet(): ReactNode {
 *   const say = useWords(notesWords);
 *   return (
 *     <Sheet title={say("title")}>
 *       <p>{say("empty")}</p>
 *     </Sheet>
 *   );
 * }
 */
export function Sheet({ title, children }: SheetProps): ReactNode {
  const say = useWords(layersWords);
  const titleId = useId();
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  return (
    <div className="sheet">
      {/* Only for a finger: a key and a screen reader have the button. */}
      <div className="sheet-beside" aria-hidden="true" onClick={close} />
      <section className="sheet-panel" aria-labelledby={titleId}>
        <div className="sheet-head">
          <h1 id={titleId} className="sheet-title" tabIndex={-1} ref={first}>
            {title}
          </h1>
          <Button onClick={close}>{say("close")}</Button>
        </div>
        <div className="sheet-content">{children}</div>
      </section>
    </div>
  );
}
