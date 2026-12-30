// The notes as a file for the reader. It is made here on the device and goes only to where the reader puts it.
import type { AppLanguage, ModuleContext, Result } from "@app/core/contracts";
import { writeNotes } from "@app/core/notes";
import { filesPort } from "@app/platform/files";
import type { KnownBooks } from "../../shell/reading/index.ts";
import type { NotesGroup } from "./noted-books.ts";
import { writePlace } from "./write-place.ts";

/** What the file is made of. */
export interface NotesToSave {
  readonly groups: readonly NotesGroup[];
  readonly known: KnownBooks;
  readonly language: AppLanguage;
  readonly texts: {
    /** The name of the file, without its ending. */
    readonly name: string;
    readonly bookmark: string;
    /** "Page {page}". */
    readonly page: string;
    readonly chapter: string;
    /** Stands for the title of a book that nobody knows any more. */
    readonly noBook: string;
  };
}

/** Writes the text of the file. */
export function writeFile({ groups, known, language, texts }: NotesToSave): string {
  return writeNotes(
    groups.map(({ book, notes }) => ({
      title: book?.title ?? texts.noBook,
      authors: book?.authors ?? [],
      notes,
    })),
    {
      describe: (note) =>
        writePlace(note, { known, language, page: texts.page, chapter: texts.chapter }),
      bookmark: texts.bookmark,
    },
  );
}

/** Saves the file where the reader wants it. `false` when they have closed the window that asks. */
export function saveNotes({ bodyOf }: ModuleContext, notes: NotesToSave): Promise<Result<boolean>> {
  return bodyOf(filesPort).save({
    name: `${notes.texts.name}.md`,
    content: new Blob([writeFile(notes)], { type: "text/markdown" }),
  });
}
