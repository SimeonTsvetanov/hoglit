// The sheet for time with a book that this app has not seen: how long, read or heard, when, and one press.
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { useLaterWords, useWords } from "../../../shell/words/index.ts";
import type { CompanionView } from "../companion-store.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { byHandWords } from "./by-hand-words.ts";
import { Writing } from "./writing.tsx";
import "./by-hand.css";

/** Opens it once its texts are there and it is known what was added before. */
export function ByHandSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(byHandWords);
  if (words === "missing") throw new Error("The texts for time by hand did not load.");
  const view = useCompanion(context);
  if (words !== "there" || view.state === "reading") return null;
  return <Opened context={context} view={view} />;
}

interface OpenedProps extends PartProps {
  readonly view: Exclude<CompanionView, { readonly state: "reading" }>;
}

function Opened({ context, view }: OpenedProps): ReactNode {
  const say = useWords(byHandWords);
  const sayCompanion = useWords(companionWords);
  if (view.state === "unreadable") {
    return (
      <Sheet title={say("title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  const name = view.name ?? sayCompanion("screen.title");
  return <Writing context={context} records={view.records} name={name} />;
}
