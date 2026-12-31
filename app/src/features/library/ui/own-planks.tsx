// The shelves that the reader has made, among the others on the first screen.
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { useLaterWords, useWords } from "../../../shell/words/index.ts";
import type { FilledShelf } from "../arrange-shelf.ts";
import { planksWords } from "../planks-words.ts";
import type { BookGridProps } from "./book-grid.tsx";
import { Plank } from "./plank.tsx";
import { placesOf } from "./shelf-place.tsx";
import "./paper-tile.css";

/** So many covers stand in a row. The way to the others is beside the name of the shelf. */
const MOST = 12;

type OwnPlanksProps = Omit<BookGridProps, "first" | "books"> & {
  readonly shelves: readonly FilledShelf[];
};

/** Draws them once their texts are there. An empty one stays too: the reader has made it, and would look for it. */
export function OwnPlanks({ shelves, ...given }: OwnPlanksProps): ReactNode {
  if (useLaterWords(planksWords) !== "there") return null;
  return shelves.map((shelf) => <OwnPlank key={shelf.id} shelf={shelf} {...given} />);
}

function OwnPlank({
  shelf: { id, name, books },
  ...given
}: Omit<OwnPlanksProps, "shelves"> & { readonly shelf: FilledShelf }): ReactNode {
  const say = useWords(planksWords);
  return (
    <Plank
      name="own"
      title={name}
      count={books.length}
      wayOn={{
        label: say("own.open"),
        onPress: () => {
          openScreen("sheet.own-shelf", { bookId: id });
        },
      }}
    >
      {placesOf(books.slice(0, MOST), { ...given, shelfId: id })}
      {books.length === 0 && (
        <>
          <li className="library-place">
            <button
              type="button"
              className="library-cover-button library-paper"
              aria-haspopup="dialog"
              onClick={() => {
                openScreen("sheet.fill-own-shelf", { bookId: id });
              }}
            >
              <Icon name="add" />
              <span>{say("own.fill")}</span>
            </button>
          </li>
          <li className="library-plank-hint">{say("own.emptyText")}</li>
        </>
      )}
    </Plank>
  );
}
