// The ribbon in the bar above the page and the one on the listening screen: one press marks the place, the next one takes the mark away.
// They share a file because each file that a manifest names makes the first screen heavier.
import { type OpenSound, openSound } from "@app/engines/player";
import { type ReactNode, useSyncExternalStore } from "react";
import { type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { useOpenBook } from "../../../shell/reading/index.ts";
import { bookmarkBefore, bookmarkInRecording, bookmarkOf, bookmarkOn } from "../make-note.ts";
import { useNotes } from "../use-notes.ts";
import { RibbonButton } from "./ribbon-button.tsx";

/** The part for the slot `reader.button`. */
export function BookmarkButton({ context }: PartProps): ReactNode {
  const book = useOpenBook(useBookId());
  const { store, notes } = useNotes(context);
  if (book === undefined) return null;
  return (
    <RibbonButton store={store} bookmark={bookmarkOn(book, notes)} make={() => bookmarkOf(book)} />
  );
}

/** The part for the slot `player.button`. */
export function ListeningBookmark({ context }: PartProps): ReactNode {
  const bookId = useBookId();
  const sound = useSyncExternalStore(openSound.subscribe, openSound.current);
  if (sound?.about.bookId !== bookId) return null;
  return sound && <BookmarkHere context={context} sound={sound} />;
}

function BookmarkHere({ context, sound }: PartProps & { readonly sound: OpenSound }): ReactNode {
  const { store, notes } = useNotes(context);
  const { position } = useSyncExternalStore(sound.subscribe, sound.current);
  return (
    <RibbonButton
      store={store}
      bookmark={bookmarkBefore(sound.about, position, notes)}
      make={() => bookmarkInRecording(sound.about, sound.current())}
    />
  );
}
