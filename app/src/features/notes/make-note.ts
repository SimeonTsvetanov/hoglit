// What becomes a note: the words that were selected, or the page that is open.
import type { SelectedText } from "@app/core/contracts";
import type { OpenSound, SoundState } from "@app/engines/player";
import { HIGHLIGHT_COLOURS, type HighlightColour } from "@app/core/library";
import type { KeptNote } from "@app/core/notes";
import type { OpenBook } from "../../shell/reading/index.ts";
import { placeInRecording } from "../../shell/sound/index.ts";
import type { NewNote } from "./notes-store.ts";

/** Makes a highlight of the selected words. */
export function highlightOf(
  { bookId, editionId }: OpenBook,
  { from, to, words }: SelectedText,
  colour: HighlightColour,
): NewNote {
  return { bookId, editionId, what: "highlight", from, to, quote: words, colour };
}

/** Makes a bookmark at the place of the open page. It keeps how the text goes on, so that the list can say where it is. */
export function bookmarkOf({ bookId, editionId, shown: { place } }: OpenBook): NewNote {
  // The text of a place knows no lines, so "CHAPTER I." and the title below it come without a gap.
  const quote = place.around.after.trim().replace(/[.!?](?=\p{Lu}\p{Ll})/gu, "$& ");
  return { bookId, editionId, what: "bookmark", from: place, quote };
}

/** Returns the bookmark on the open page, if there is one. */
export function bookmarkOn(
  { seenMarks }: OpenBook,
  notes: readonly KeptNote[],
): KeptNote | undefined {
  return notes.find(({ id, what }) => what === "bookmark" && seenMarks.includes(id));
}

/** Makes a bookmark at the second that is heard. A recording has no words that the list could show. */
export function bookmarkInRecording(
  { bookId, editionId }: OpenSound["about"],
  { chapter, position }: Pick<SoundState, "chapter" | "position">,
): NewNote {
  const from = placeInRecording(chapter, position);
  return { bookId, editionId, what: "bookmark", from, quote: "" };
}

/** So long after its second a bookmark is still here: whoever has pressed too early can take it away again. */
const HERE_SECONDS = 10;

/** Returns the bookmark that the sound has just passed, if there is one. */
export function bookmarkBefore(
  { editionId }: OpenSound["about"],
  position: number,
  notes: readonly KeptNote[],
): KeptNote | undefined {
  return notes.find(({ what, editionId: of, from: { secondsBefore } }) => {
    if (what !== "bookmark" || of !== editionId || secondsBefore === undefined) return false;
    return secondsBefore <= position && position < secondsBefore + HERE_SECONDS;
  });
}

/** Returns the colour that the reader took last: most readers stay with one. */
export function lastColour(notes: readonly KeptNote[]): HighlightColour {
  const [latest] = notes
    .filter(({ what }) => what === "highlight")
    .toSorted((one, other) => other.changedAt - one.changedAt);
  return HIGHLIGHT_COLOURS.find((colour) => colour === latest?.colour) ?? "yellow";
}
