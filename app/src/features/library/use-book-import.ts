// The ways of a file onto the shelf, for the screen: the file window, a drop, and what another app has sent.
import type { ModuleContext } from "@app/core/contracts";
import { type Delivery, filesPort } from "@app/platform/files";
import { type RefObject, useEffect, useState, useSyncExternalStore } from "react";
import { openScreen } from "../../shell/layers/index.ts";
import { useWords } from "../../shell/words/index.ts";
import { type BookImport, createBookImport, type ImportView } from "./book-import.ts";
import { pickBooks } from "./pick-books.ts";
import { endRemoval } from "./removal.ts";
import { askAboutShared } from "./shared-question.ts";
import { libraryWords } from "./words.ts";

/** What the screen needs to let the reader add books. */
interface BookImportControls extends Pick<BookImport, "stop" | "close"> {
  readonly view: ImportView;
  /** Whether something is held over the window that can be dropped now. */
  readonly isDropNear: boolean;
  /** Opens the file window. Call it directly in the handler of a tap, or the browser refuses. */
  readonly pick: () => void;
}

/**
 * Takes books for as long as the component is drawn.
 *
 * @param canImport - Whether any engine can open a book. While none can, a drop is turned away.
 * @param shelfPart - An element of the shelf, to know whether another screen lies over it.
 */
export function useBookImport(
  context: ModuleContext,
  canImport: boolean,
  shelfPart: RefObject<HTMLElement | null>,
): BookImportControls {
  const [bookImport] = useState(() => createBookImport(context.contextOf("shell.import")));
  const [isDropNear, setIsDropNear] = useState(false);
  const files = context.bodyOf(filesPort);
  const notice = useWords(libraryWords)("place.copying");
  useEffect(() => {
    if (!canImport) return;
    const add = (delivery: Delivery): void => {
      // The answers stand on the shelf, and something may have been dropped on Settings.
      if (shelfPart.current?.closest("[inert]")) openScreen("main.shelf");
      void endRemoval().then(() => bookImport.add(delivery));
    };
    return files.receiveWith({
      receive: (delivery) => {
        if (delivery.isUnproven !== true) add(delivery);
        else {
          askAboutShared(delivery, () => {
            add(delivery);
          });
        }
      },
      hover: setIsDropNear,
    });
  }, [bookImport, canImport, files, shelfPart]);
  return {
    view: useSyncExternalStore(bookImport.subscribe, bookImport.current),
    isDropNear,
    pick: () => void pickBooks(context, notice),
    stop: bookImport.stop,
    close: bookImport.close,
  };
}
