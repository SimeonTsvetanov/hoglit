// The shelves one below the other: started, new, those that the reader has made, finished, wanted.
import type { Failure } from "@app/core/contracts";
import { lazy, type ReactNode, Suspense, useMemo, useState } from "react";
import { FailureNote, openScreen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type FilledShelf, sortIntoShelves } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";
import { BookGrid, type BookGridProps } from "./book-grid.tsx";
import { PaperTile } from "./paper-tile.tsx";
import { Plank, useAll } from "./plank.tsx";
import { placesOf } from "./shelf-place.tsx";
import "./planks.css";

/** This shelf comes after the first screen: it stands far below, and counts what was finished this year. */
const FinishedPlank = lazy(() =>
  import("./finished-plank.tsx").then((file) => ({ default: file.FinishedPlank })),
);

/** Most readers have none of their own. */
const OwnPlanks = lazy(() =>
  import("./own-planks.tsx").then((file) => ({ default: file.OwnPlanks })),
);

/** Its hedgehog is drawn by another module, which comes later too. */
const PickButton = lazy(() =>
  import("./pick-button.tsx").then((file) => ({ default: file.PickButton })),
);

/** So many covers stand in a row. The way to the others is beside the name of the shelf. */
const MOST = 12;
/** So few that all of them are seen anyway. */
const FEW = 3;
/** From how many books on there is something to choose between. */
const FEWEST_TO_PICK = 2;

type PlanksProps = Omit<BookGridProps, "first" | "onFailure"> & {
  /** The cover that adds a book. */
  readonly add: ReactNode;
  readonly ownShelves: readonly FilledShelf[];
};

/**
 * Draws them. A shelf without a book is not there, but for the wishes, which say how a book comes to stand on them, and those
 * of the reader. A new book that was put on one of these has left the new ones: somebody has given it a place.
 */
export function Planks({ books, add, ownShelves, ...given }: PlanksProps): ReactNode {
  const say = useWords(libraryWords);
  const shelves = useMemo(() => sortIntoShelves(books), [books]);
  const { started, wanted, new: fresh, finished } = shelves;
  const unplaced = fresh.filter(({ isOnOwnShelf }) => !isOnOwnShelf);
  const [failure, setFailure] = useState<Failure>();
  const parts = { ...given, onFailure: setFailure };
  const canPick = started.length + wanted.length + fresh.length >= FEWEST_TO_PICK;
  return (
    <div className="library-planks">
      {failure && <FailureNote failure={failure} />}
      {started.length > 0 && <Row name="started" books={started} {...parts} />}
      {canPick && (
        // Its room is there before it comes, so that nothing below it moves.
        <div className="library-pick-place">
          <Suspense>
            <PickButton />
          </Suspense>
        </div>
      )}
      <Row name="new" books={unplaced} first={add} {...parts} />
      {ownShelves.length > 0 && (
        <Suspense>
          <OwnPlanks shelves={ownShelves} {...parts} />
        </Suspense>
      )}
      {finished.length > 0 && (
        // Its room, too: the wishes stand below it.
        <Suspense fallback={<div className="library-finished-place" />}>
          <FinishedPlank books={finished} {...parts} />
        </Suspense>
      )}
      <Plank
        name="wanted"
        title={say("plank.wanted")}
        count={wanted.length}
        wayOn={
          wanted.length > 1
            ? {
                label: say("plank.order"),
                onPress: () => {
                  openScreen("sheet.wishes");
                },
              }
            : undefined
        }
      >
        {placesOf(wanted.slice(0, MOST), parts)}
        <PaperTile />
        {wanted.length === 0 && <li className="library-plank-hint">{say("plank.hint")}</li>}
      </Plank>
    </div>
  );
}

interface RowProps extends BookGridProps {
  readonly name: "started" | "new";
}

/** A row of covers that opens into all of them. */
function Row({ name, books, first, ...given }: RowProps): ReactNode {
  const say = useWords(libraryWords);
  const { wayOn, isOpen } = useAll(books.length > FEW);
  if (books.length === 0 && first === undefined) return null;
  return (
    <Plank
      name={name}
      title={say(name === "started" ? "plank.started" : "plank.new")}
      count={books.length}
      wayOn={wayOn}
      all={isOpen ? <BookGrid {...{ first, books }} {...given} /> : undefined}
    >
      {first !== undefined && <li className="library-place">{first}</li>}
      {placesOf(books.slice(0, MOST), given)}
    </Plank>
  );
}
