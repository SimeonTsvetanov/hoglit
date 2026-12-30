// What the boat has brought, taken out of it: one find from near, or all that has waited together.
import type { FindCode } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import {
  closeScreen,
  FailureNote,
  openScreen,
  type PartProps,
  Sheet,
} from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { useCompanion } from "../use-companion.ts";
import { useFindWords } from "../use-later-texts.ts";
import { findWords } from "../later-words.ts";
import { type Collection, collectionOf, rarityOf } from "./collection.ts";
import { FindGrid } from "./find-grid.tsx";
import { FindIcon } from "./find-icon.tsx";
import { FIND_NAMES, storyOf } from "./find-names.ts";
import { keepOpened } from "./opened-finds.ts";
import "./finds-sheet.css";

/** Empties the boat once its texts are there and it is known what lies in it. */
export function FindsSheet({ context }: PartProps): ReactNode {
  const hasWords = useFindWords();
  const view = useCompanion(context);
  if (!hasWords || view.state === "reading") return null;
  if (view.state === "unreadable") return <Unreadable failure={view.failure} />;
  return <Emptied context={context} collection={collectionOf(view.records, view.openedFinds)} />;
}

function Unreadable({ failure }: { readonly failure: Failure }): ReactNode {
  const say = useWords(findWords);
  return (
    <Sheet title={say("title")}>
      <FailureNote failure={failure} />
    </Sheet>
  );
}

/** Whoever sees the finds has them. They are kept at once, and stay on the sheet until it closes. */
function Emptied({
  context,
  collection,
}: PartProps & { readonly collection: Collection }): ReactNode {
  const say = useWords(findWords);
  const sayCount = useSayCount(findWords);
  const [{ waiting, steps }] = useState(collection);
  const [failure, setFailure] = useState<Failure>();
  useEffect(() => {
    if (waiting.length > 0) void keepOpened(context, steps).then(setFailure);
  }, [context, waiting, steps]);
  const [first] = waiting;
  const note = failure && <FailureNote failure={failure} />;
  if (first === undefined) {
    return (
      <Sheet title={say("empty.title")}>
        <p>{say("empty.next")}</p>
        <ToAll />
      </Sheet>
    );
  }
  if (waiting.length === 1) {
    return (
      <Sheet title={say(FIND_NAMES[first])}>
        {note}
        <OneFind of={first} times={timesOf(first, collection)} />
        <ToAll />
      </Sheet>
    );
  }
  const counted = Map.groupBy(waiting, (code) => code);
  return (
    <Sheet title={sayCount("waits", waiting.length)} isTall>
      {note}
      <FindGrid finds={[...counted].map(([code, all]) => ({ code, times: all.length }))} />
      <ToAll />
    </Sheet>
  );
}

/** Returns how often a find has come, with the one that is on the sheet, whether it is kept already or not. */
function timesOf(code: FindCode, { groups, waiting }: Collection): number {
  const kept = Object.values(groups)
    .flat()
    .find((find) => find.code === code);
  return (kept?.times ?? 0) + waiting.filter((one) => one === code).length;
}

function OneFind({ of, times }: { readonly of: FindCode; readonly times: number }): ReactNode {
  const say = useWords(findWords);
  const rarity = rarityOf(of);
  const story = storyOf(of);
  return (
    <div className="one-find">
      {/* The box comes up, with the drawing in it: a phone moves a box by itself, and a drawing it draws anew in every frame. */}
      <span className="one-find-icon">
        <FindIcon of={of} />
      </span>
      {rarity !== "common" && (
        <strong>{say(rarity === "seldom" ? "is.seldom" : "is.treasure")}</strong>
      )}
      {story && <p>{say(story)}</p>}
      <p>{times > 1 ? fillText(say("times"), { count: String(times) }) : say("is.new")}</p>
    </div>
  );
}

function ToAll(): ReactNode {
  const say = useWords(findWords);
  return (
    <div className="finds-to-all">
      <Button
        onClick={() => {
          closeScreen("sheet.finds");
          openScreen("companion.finds");
        }}
      >
        {say("toAll")}
      </Button>
    </div>
  );
}
