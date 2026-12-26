// The search in the open book: a field, and every place where its words stand.
import type { Outline } from "@app/core/contracts";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Seeker, type Seeking, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { SearchField } from "../../../shell/look/index.ts";
import { type OpenBook, useOpenBook } from "../../../shell/reading/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import type { BookSearch, SearchView } from "../book-search.ts";
import { clearFound } from "../go-to-found.ts";
import { searchOf } from "../open-searches.ts";
import { searchWords } from "../words.ts";
import { FoundList } from "./found-list.tsx";
import "./search-sheet.css";

/** Shows it over the page of the book. */
export function SearchSheet(): ReactNode {
  const say = useWords(searchWords);
  const book = useOpenBook(useBookId());
  const [search] = useState(() => searchOf(book?.bookId));
  const outline = book?.outline;
  const canSearch = search !== undefined && book !== undefined && outline !== undefined;
  return (
    <Sheet title={say("title")} isTall keepsHeight isToRead={!canSearch}>
      {canSearch ? (
        <Search book={book} outline={outline} search={search} />
      ) : (
        <p>{say("notYet")}</p>
      )}
    </Sheet>
  );
}

interface SearchProps {
  readonly book: OpenBook;
  readonly outline: Outline;
  readonly search: BookSearch;
}

function Search({ book, outline, search }: SearchProps): ReactNode {
  const say = useWords(searchWords);
  const view = useSyncExternalStore(search.subscribe, search.current);
  return (
    <div className="search">
      <SearchField
        label={say("label")}
        hint={say("hint")}
        clear={say("clear")}
        typed={view.typed}
        startsHere={view.typed === ""}
        picture={<Seeker doing={doingOf(view)} lookedFor={view.typed} />}
        onType={(typed) => {
          search.type(typed);
          if (typed === "") clearFound(book);
        }}
      >
        <Answer view={view} />
      </SearchField>
      {/* Another word begins again with the first places. */}
      <FoundList key={view.typed} book={book} outline={outline} search={search} view={view} />
    </div>
  );
}

/** Says in words how many places there are. A number that still grows is not said, or a screen reader would never rest. */
function Answer({ view }: { readonly view: SearchView }): ReactNode {
  const say = useWords(searchWords);
  const sayCount = useSayCount(searchWords);
  const { state, typed, found, unread } = view;
  if (state === "idle") return null;
  if (state === "searching") return say("searching");
  return (
    <>
      <span>
        {found.length === 0
          ? fillText(say("none"), { typed: typed.trim() })
          : sayCount("found", found.length)}
      </span>
      {unread > 0 && <span>{say("unread")}</span>}
    </>
  );
}

/** What the hedgehog beside the answer does. */
function doingOf({ state, found }: SearchView): Seeking {
  if (state === "idle") return "waiting";
  if (state === "searching") return "looking";
  return found.length > 0 ? "found" : "nothing";
}
