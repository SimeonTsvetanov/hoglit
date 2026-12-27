// A quiet note on the shelf with something new, and a way to put it away. Its styles are in news-note.css.
import type { ReactElement, ReactNode } from "react";
import { IconButton } from "./icon-button.tsx";

interface NewsNoteProps {
  /** One `Row` that leads on, or `false` while there is no news. Two conditions beside each other would be a list, never empty. */
  readonly children: ReactElement | false | undefined;
  readonly closeLabel: string;
  readonly onClose: () => void;
}

/**
 * Draws the note, or only its place: a screen reader speaks of what changes in a place that it knows already.
 *
 * @example
 * <NewsNote closeLabel={say("news.close")} onClose={close}>{news && <Row … />}</NewsNote>
 */
export function NewsNote({ children, closeLabel, onClose }: NewsNoteProps): ReactNode {
  return (
    <div role="status">
      {children !== undefined && children !== false && (
        <div className="news-note">
          {children}
          <IconButton icon="close" label={closeLabel} onClick={onClose} />
        </div>
      )}
    </div>
  );
}
