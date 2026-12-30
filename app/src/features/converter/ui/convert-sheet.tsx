// The sheet of the converter: which book, what it should become, the hedgehog while it is made, and the new file.
import { type ReactNode, useState } from "react";
import {
  FailureNote,
  type PartProps,
  Seeker,
  Sheet,
  useBookId,
} from "../../../shell/layers/index.ts";
import { useLaterWords, useWords } from "../../../shell/words/index.ts";
import { type Choice, FIRST_CHOICE, settleChoice } from "../choice.ts";
import { type Converting, useConverting } from "../use-converting.ts";
import { converterWords, sheetWords } from "../words.ts";
import { AskFormat } from "./ask-format.tsx";
import { ChooseBook } from "./choose-book.tsx";
import { MakeBook } from "./make-book.tsx";
import "./converter.css";

/** Leads through it. Opened with a book of the shelf, it begins with that one. */
export function ConvertSheet({ context }: PartProps): ReactNode {
  const say = useWords(converterWords);
  const converting = useConverting(context, useBookId());
  const words = useLaterWords(sheetWords);
  if (words === "missing") throw new Error("The texts of the converter did not load.");
  return (
    <Sheet title={say("title")} isTall>
      {words === "there" && <Steps context={context} {...converting} />}
    </Sheet>
  );
}

function Steps({ context, step, ...ways }: Converting & PartProps): ReactNode {
  const say = useWords(sheetWords);
  // Kept from one book to the next: whoever converts for a reader has the same one the next time.
  const [wanted, setWanted] = useState<Choice>(FIRST_CHOICE);
  if (step.at === "opening") {
    return (
      <div className="seeker-line converter-opening">
        <Seeker doing="looking" lookedFor="" />
        <p role="status">{say("opening")}</p>
      </div>
    );
  }
  if (step.at === "choose") {
    return <ChooseBook context={context} {...step} onPick={ways.pick} onTake={ways.take} />;
  }
  if (step.at === "ask") {
    const { book, failure } = step;
    const choice = settleChoice(wanted, book.targets);
    const start = (): void => {
      const screen = choice.repairFor === undefined ? undefined : say(choice.repairFor);
      const words = { contents: say("label.contents"), cover: say("label.cover"), screen };
      void ways.convert(book, choice, words);
    };
    return (
      <>
        {failure && <FailureNote failure={failure} />}
        <AskFormat
          {...{ book, choice }}
          onChoose={setWanted}
          onStart={start}
          onOther={ways.startOver}
        />
      </>
    );
  }
  return <MakeBook context={context} step={step} onStop={ways.stop} onOther={ways.startOver} />;
}
