// The frame of a sheet: a panel at the lower edge of its page, over which what it is about can still be seen.
import { type ReactNode, useId, useRef } from "react";
import { scrollWithKeys } from "../scroll-with-keys.ts";
import { useFrame } from "../use-frame.ts";
import { useSheetDrag } from "../use-sheet-drag.ts";
import { CloseButton } from "./close-button.tsx";

interface SheetProps {
  /** The heading. A screen reader says it when the sheet opens. */
  readonly title: string;
  /** `true` for a long list: it may take almost the whole height. */
  readonly isTall?: boolean;
  /** `true` when its content comes and goes while the reader types: then it has its whole height from the beginning. */
  readonly keepsHeight?: boolean;
  /** `true` when each press changes what lies above the sheet: then that is neither shaded nor blurred. */
  readonly showsBehind?: boolean;
  /** `true` when nothing in it can be pressed: then the content takes the focus itself, so that the arrow keys scroll it. */
  readonly isToRead?: boolean;
  /** What stands between the heading and the content and does not scroll. It may reach above the edge of the panel. */
  readonly crown?: ReactNode | undefined;
  /** `true` when the crown stays below the heading, which then has its whole line. */
  readonly isCrownInside?: boolean;
  readonly children: ReactNode;
}

/**
 * Draws a sheet. It belongs to a screen of the layer `sheet`. It takes at most two thirds of the height; where that is too
 * little, its content scrolls. What lies behind is shaded and blurred. On two pages it stands on the right one.
 *
 * The X, Back, Escape, a tap beside it and a pull downwards all close it. What is chosen in it holds at once, so it has no
 * "Save".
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
export function Sheet({
  title,
  isTall = false,
  keepsHeight = false,
  showsBehind = false,
  isToRead = false,
  crown,
  isCrownInside = false,
  children,
}: SheetProps): ReactNode {
  const titleId = useId();
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const panel = useRef<HTMLElement>(null);
  const drag = useSheetDrag(panel, close);
  return (
    <div
      className="sheet"
      data-tall={isTall}
      data-keeps-height={keepsHeight}
      data-shows-behind={showsBehind}
      data-crowned={crown !== undefined && (isCrownInside ? "inside" : true)}
    >
      {/* Only for a finger: a key and a screen reader have the button. */}
      <div className="sheet-beside" aria-hidden="true" onClick={close} />
      <section className="sheet-panel" aria-labelledby={titleId} ref={panel}>
        <div className="sheet-head" {...drag}>
          <h1 id={titleId} className="sheet-title" tabIndex={-1} ref={first}>
            {title}
          </h1>
          <CloseButton onClick={close} />
        </div>
        {crown !== undefined && (
          <div className="sheet-crown" {...drag}>
            {crown}
          </div>
        )}
        <div className="sheet-content" {...(isToRead && scrollWithKeys(titleId))}>
          {children}
        </div>
      </section>
    </div>
  );
}
