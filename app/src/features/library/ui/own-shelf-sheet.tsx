// One shelf of the reader: its books, each with the way out, and what can be done with the shelf itself.
import type { Failure, ModuleContext, Stored } from "@app/core/contracts";
import type { OwnShelf } from "@app/core/library";
import { type ReactNode, useState } from "react";
import {
  FailureNote,
  openScreen,
  type PartProps,
  Sheet,
  useBookId,
} from "../../../shell/layers/index.ts";
import { Action, Button } from "../../../shell/look/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import type { FilledShelf } from "../arrange-shelf.ts";
import { bringShelfBack, removeOwnShelf, renameOwnShelf } from "../own-shelves.ts";
import { planksWords } from "../planks-words.ts";
import { useOwnShelves } from "../use-shelf.ts";
import { PEN } from "./drawings.ts";
import { MissingOwnShelf } from "./missing-own-shelf.tsx";
import { NameForm } from "./name-form.tsx";
import { OwnShelfBooks } from "./own-shelf-books.tsx";
import "./own-shelves.css";

/** Opens it once its texts and the shelf are there. A removed shelf stays here until the sheet closes, and can come back. */
export function OwnShelfSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(planksWords);
  const shelfId = useBookId();
  const shelves = useOwnShelves(context);
  const [removed, setRemoved] = useState<Stored<OwnShelf>>();
  if (words !== "there" || shelves === undefined) return null;
  const shelf = shelves.find(({ id }) => id === shelfId);
  if (shelf !== undefined) return <Opened {...{ shelf, context }} onRemoved={setRemoved} />;
  if (removed !== undefined) return <Removed {...{ removed, context }} />;
  return <MissingOwnShelf />;
}

interface OpenedProps {
  readonly shelf: FilledShelf;
  readonly context: ModuleContext;
  readonly onRemoved: (removed: Stored<OwnShelf> | undefined) => void;
}

function Opened({ shelf, context, onRemoved }: OpenedProps): ReactNode {
  const say = useWords(planksWords);
  const [isNaming, setIsNaming] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [failure, setFailure] = useState<Failure>();
  const { id, name } = shelf;
  const rename = async (next: string): Promise<void> => {
    const refused = await renameOwnShelf(context, id, next);
    setProblem(refused === "taken" ? say("own.taken") : undefined);
    setFailure(refused === "taken" ? undefined : refused);
    if (refused === undefined) setIsNaming(false);
  };
  const remove = async (): Promise<void> => {
    const removed = await removeOwnShelf(context, id);
    if (removed.ok) onRemoved(removed.value);
    else setFailure(removed.error);
  };
  return (
    <Sheet title={name} isTall>
      <div className="library-own">
        <div className="library-own-ways">
          <Action
            icon="add"
            text={say("own.fill")}
            onClick={() => {
              openScreen("sheet.fill-own-shelf", { bookId: id });
            }}
          />
          <Action
            icon={PEN}
            text={say("own.rename")}
            onClick={() => {
              setIsNaming(!isNaming);
              setProblem(undefined);
            }}
          />
          <Action icon="remove" text={say("own.remove")} onClick={() => void remove()} />
        </div>
        {failure && <FailureNote failure={failure} />}
        {isNaming && (
          <NameForm
            name={name}
            keepText={say("own.keep")}
            startsHere
            problem={problem}
            onKeep={rename}
          />
        )}
        <OwnShelfBooks shelf={shelf} context={context} onFailure={setFailure} />
      </div>
    </Sheet>
  );
}

/** What is said after a shelf was removed. Nobody is asked before that, because one touch brings it back whole. */
function Removed({
  removed,
  context,
}: Pick<OpenedProps, "context"> & { readonly removed: Stored<OwnShelf> }): ReactNode {
  const say = useWords(planksWords);
  const [failure, setFailure] = useState<Failure>();
  return (
    <Sheet title={fillText(say("own.removed"), { name: removed.name })}>
      <div className="library-own">
        <p role="status">{say("own.removedText")}</p>
        {failure && <FailureNote failure={failure} />}
        <Button
          kind="main"
          onClick={() => {
            void bringShelfBack(context, removed).then(setFailure);
          }}
        >
          {say("own.bringBack")}
        </Button>
      </div>
    </Sheet>
  );
}
