// The marks of footnotes and endnotes. A document gives them ids; a reader sees numbers, from the first one of the book to the last.
import {
  type Content,
  makeElement,
  type MarkupElement,
  type WrittenNote,
} from "@app/engines/books";

/** Counts the notes of one document in the order in which the text asks for them. */
export interface NoteMarks {
  /** Makes the mark for a note by its id, or nothing when the document has no such note. */
  readonly ask: (id: string) => MarkupElement | undefined;
  /** All notes that were asked for, by the ids to which the marks lead. */
  readonly notes: ReadonlyMap<string, WrittenNote>;
}

/**
 * Begins to count.
 *
 * @param write - Writes the blocks of a note, once, when it is asked for first.
 */
export function createNoteMarks(write: (id: string) => Content | undefined): NoteMarks {
  const notes = new Map<string, WrittenNote>();
  const goals = new Map<string, string>();
  return {
    notes,
    ask: (id) => {
      const known = goals.get(id);
      const mark = String(goals.size + 1);
      const goal = known ?? `hoglit-note-${mark}`;
      if (known === undefined) {
        goals.set(id, goal); // before the note is written: a wrong one asks for itself
        const blocks = write(id);
        if (blocks === undefined) {
          goals.delete(id);
          return undefined;
        }
        notes.set(goal, { mark, blocks });
      }
      const shown = notes.get(goal)?.mark ?? mark;
      return makeElement("a", { href: `#${goal}`, class: "note" }, [shown]);
    },
  };
}
