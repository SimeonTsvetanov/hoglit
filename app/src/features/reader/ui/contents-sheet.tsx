// The contents of the open book: its chapters as the book nests them, and the way to each.
import type { ContentsEntry, Outline } from "@app/core/contracts";
import { findEntryAt, measureEntries } from "@app/core/sessions";
import { type ReactNode, type Ref, useEffect, useMemo, useRef } from "react";
import { closeScreen, type PartProps, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { type OpenBook, useOpenBook } from "../../../shell/reading/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { toMinutes } from "../describe-position.ts";
import { type NestedEntry, nestEntries } from "../nest-entries.ts";
import { placeOfEntry } from "@app/core/locator";
import { useBook } from "../use-book.ts";
import { readerWords } from "../words.ts";
import "./contents-sheet.css";

/** Shows the chapters of the book that it was opened with, with the one that is being read in sight. */
export function ContentsSheet({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const bookId = useBookId();
  const page = useOpenBook(bookId);
  const current = useRef<HTMLButtonElement>(null);
  const hasPage = page !== undefined;
  useEffect(() => {
    // After the frame has given the focus to its heading, which stands at the top.
    if (hasPage) current.current?.scrollIntoView({ block: "center" });
  }, [hasPage]);
  return (
    <Sheet title={say("contents")} isTall>
      {page === undefined || bookId === undefined ? (
        <p>{say("contents.noBook")}</p>
      ) : (
        <Chapters context={context} bookId={bookId} page={page} current={current} />
      )}
    </Sheet>
  );
}

interface ChaptersProps extends PartProps {
  readonly bookId: string;
  readonly page: OpenBook;
  /** For the entry that is being read. */
  readonly current: Ref<HTMLButtonElement>;
}

function Chapters({ context, bookId, page, current }: ChaptersProps): ReactNode {
  const { outline, shown, wordsPerMinute, goTo } = page;
  const book = useBook(context, bookId);
  const isFixed = shown.page !== undefined;
  const { tree, words } = useMemo(() => {
    const listed = listEntries(outline, book?.title ?? "");
    const contents = isFixed ? listed.map(numberEntry) : listed;
    return {
      tree: nestEntries(contents),
      words: outline === undefined || isFixed ? [] : measureEntries({ ...outline, contents }),
    };
  }, [outline, book, isFixed]);
  // A book that is one piece, or was not counted, is read in its only entry.
  const currentIndex =
    outline === undefined || outline.contents.length === 0 ? 0 : findEntryAt(outline, shown.place);
  return (
    <div lang={book?.language}>
      <Entries
        entries={tree}
        look={{
          currentIndex,
          current,
          minutesOf: (index) => {
            const count = words[index];
            return count === undefined ? undefined : toMinutes(count, wordsPerMinute);
          },
          onChoose: (entry) => {
            closeScreen("sheet.contents");
            goTo(placeOfEntry(outline, entry, shown.place.countingRule));
          },
        }}
      />
    </div>
  );
}

/** Returns the contents of a book, or one entry for the whole of it when it has none (docs/SPEC.md E-16). */
function listEntries(outline: Outline | undefined, title: string): readonly ContentsEntry[] {
  const contents = outline?.contents ?? [];
  return contents.length > 0 ? contents : [{ title, depth: 0, chapter: 0, charactersBefore: 0 }];
}

/** Gives an entry the number of its page, in a book whose chapters are pages. */
const numberEntry = (entry: ContentsEntry): ContentsEntry => ({
  ...entry,
  printedPage: String(entry.chapter + 1),
});

/** What every entry of the list needs beside itself. */
interface EntryLook {
  readonly currentIndex: number | undefined;
  readonly current: Ref<HTMLButtonElement>;
  readonly minutesOf: (index: number) => number | undefined;
  readonly onChoose: (entry: ContentsEntry) => void;
}

interface EntriesProps {
  readonly entries: readonly NestedEntry[];
  readonly look: EntryLook;
}

/** Draws a list of entries, each with the list of those inside it. */
function Entries({ entries, look }: EntriesProps): ReactNode {
  return (
    <ol className="reader-contents">
      {entries.map(({ entry, index, children }) => {
        const isCurrent = index === look.currentIndex;
        return (
          <li key={index}>
            <button
              type="button"
              className="reader-entry"
              ref={isCurrent ? look.current : undefined}
              aria-current={isCurrent ? "location" : undefined}
              onClick={() => {
                look.onChoose(entry);
              }}
            >
              <EntryText entry={entry} minutes={look.minutesOf(index)} />
            </button>
            {children.length > 0 && <Entries entries={children} look={look} />}
          </li>
        );
      })}
    </ol>
  );
}

interface EntryTextProps {
  readonly entry: ContentsEntry;
  /** Missing while nobody has counted the book. */
  readonly minutes: number | undefined;
}

function EntryText({ entry: { title, printedPage }, minutes }: EntryTextProps): ReactNode {
  const say = useWords(readerWords);
  return (
    <>
      <span className="reader-entry-title">{title || say("contents.noTitle")}</span>
      <span className="reader-entry-numbers">
        {printedPage !== undefined && (
          <span>{fillText(say("contents.printedPage"), { page: printedPage })}</span>
        )}
        {minutes !== undefined && (
          <span>{fillText(say("minutes"), { count: String(minutes) })}</span>
        )}
      </span>
    </>
  );
}
