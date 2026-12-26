// The places that were found, under the chapters in which they stand.
import type { Outline } from "@app/core/contracts";
import { type ReactNode, useMemo, useState } from "react";
import { Button } from "../../../shell/look/index.ts";
import type { OpenBook } from "../../../shell/reading/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { BookSearch, SearchView } from "../book-search.ts";
import { describeFound, type FoundLine } from "../describe-found.ts";
import { goToFound } from "../go-to-found.ts";
import { searchWords } from "../words.ts";
import "./found-list.css";

/** So many places are drawn at once: a short word stands in a novel ten thousand times. */
const SHOWN_AT_ONCE = 100;

interface FoundListProps {
  readonly book: OpenBook;
  readonly outline: Outline;
  readonly search: BookSearch;
  readonly view: SearchView;
}

/** Draws them, each a button that leads there. */
export function FoundList({ book, outline, search, view }: FoundListProps): ReactNode {
  const say = useWords(searchWords);
  const [limit, setLimit] = useState(SHOWN_AT_ONCE);
  const { found } = view;
  const lines = useMemo(
    () =>
      found.slice(0, limit).flatMap((one) => {
        const text = search.textOf(one.chapter);
        return text === undefined ? [] : [describeFound(one, text, outline)];
      }),
    [found, limit, search, outline],
  );
  const groups = groupByEntry(lines);
  // The chapters of a book with fixed pages are its pages. Any other has as many as its letters are large.
  const hasPages = book.shown.page !== undefined;
  return (
    <>
      {groups.map(({ entry, lines: inEntry }) => (
        <section key={inEntry[0]?.id} className="search-chapter">
          {outline.contents.length > 0 && <h2>{titleOf(outline, entry) ?? say("beginning")}</h2>}
          <ul>
            {inEntry.map((line) => (
              <li key={line.id}>
                <button
                  type="button"
                  className="search-found"
                  lang={search.textOf(line.from.chapter)?.language}
                  onClick={() => {
                    goToFound(book, line, lines);
                  }}
                >
                  {line.before}
                  <mark>{line.words}</mark>
                  {line.after}
                  {hasPages && (
                    <span className="search-page">
                      {fillText(say("page"), { page: String(line.from.chapter + 1) })}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {found.length > limit && (
        <Button
          onClick={() => {
            setLimit(limit + SHOWN_AT_ONCE);
          }}
        >
          {say("showMore")}
        </Button>
      )}
    </>
  );
}

interface FoundGroup {
  readonly entry: number | undefined;
  readonly lines: readonly FoundLine[];
}

/** Puts neighbours with the same chapter under one heading. */
function groupByEntry(lines: readonly FoundLine[]): readonly FoundGroup[] {
  const starts = lines.flatMap(({ entry }, at) =>
    at === 0 || entry !== lines[at - 1]?.entry ? [at] : [],
  );
  return starts.map((start, index) => ({
    entry: lines[start]?.entry,
    lines: lines.slice(start, starts[index + 1]),
  }));
}

/** Returns nothing for the pages before the first chapter, and for a chapter without a title. */
function titleOf({ contents }: Outline, entry: number | undefined): string | undefined {
  const title = entry === undefined ? "" : contents[entry]?.title;
  return title === "" ? undefined : title;
}
