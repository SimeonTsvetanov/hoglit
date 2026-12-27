// One piece of text has one highlight. Words that the reader selects over highlights that are there change those, and lay no
// second colour on top of them.
import type { Failure, Result, TextSpan } from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import type { KeptNote } from "@app/core/notes";
import type { OpenBook } from "../../shell/reading/index.ts";
import type { NewNote, NotesStore } from "./notes-store.ts";

/** Returns the highlights of the open book that share at least one letter with a piece of its text. */
export function highlightsUnder(
  notes: readonly KeptNote[],
  { bookId, editionId }: Pick<OpenBook, "bookId" | "editionId">,
  { from, to }: TextSpan,
): readonly KeptNote[] {
  return notes.filter(
    (note) =>
      note.what === "highlight" &&
      note.bookId === bookId &&
      // Places of two editions have no order.
      note.editionId === editionId &&
      comparePlaces(note.from, to) < 0 &&
      comparePlaces(from, note.to ?? note.from) < 0,
  );
}

/** A piece of text whose end may be missing, as that of a bookmark is. */
type OpenSpan = Pick<KeptNote | NewNote, "from" | "to">;

const isSameSpan = (one: OpenSpan, other: OpenSpan): boolean =>
  one.to !== undefined &&
  other.to !== undefined &&
  comparePlaces(one.from, other.from) === 0 &&
  comparePlaces(one.to, other.to) === 0;

/**
 * Highlights the selected words. A highlight of exactly these words only takes the new colour. Other highlights below them go,
 * and what the reader wrote to them stays with the new one.
 *
 * @param under - What `highlightsUnder` has found below the words.
 * @returns The id of the highlight that now lies on the words.
 */
export async function highlightOver(
  store: NotesStore,
  under: readonly KeptNote[],
  fresh: NewNote,
): Promise<Result<string>> {
  const [only] = under;
  if (under.length === 1 && only !== undefined && isSameSpan(only, fresh)) {
    const refused = await store.change(only.id, { colour: fresh.colour });
    return refused ? { ok: false, error: refused } : { ok: true, value: only.id };
  }
  const texts = under.flatMap(({ text }) => text ?? []);
  const kept = await store.add({ ...fresh, ...(texts.length > 0 && { text: texts.join("\n\n") }) });
  if (!kept.ok) return kept;
  const refused = await removeHighlights(store, under);
  // Nothing of them is lost, so no list has to offer them back.
  store.forgetRemoved();
  return refused ? { ok: false, error: refused } : kept;
}

/** Removes highlights. The list of notes offers "Undo" for each until it closes. */
export async function removeHighlights(
  store: NotesStore,
  notes: readonly KeptNote[],
): Promise<Failure | undefined> {
  let failure: Failure | undefined;
  for (const { id } of notes) failure = (await store.remove(id)) ?? failure;
  return failure;
}
