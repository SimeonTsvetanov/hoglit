// "Your reading": the numbers of the reader, the first ones at once and the others on demand.
import type { AppLanguage } from "@app/core/contracts";
import type { ReadingRecords } from "@app/core/metrics";
import { type ReactNode, useId, useState } from "react";
import { Button } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { fillText } from "../fill-text.ts";
import { chooseNumbers, type NumberForm, type ShownNumber } from "../shown-numbers.ts";
import { companionWords } from "../words.ts";
import { writeCount, writeHour, writeSeconds } from "../write-amount.ts";
import "./reading-numbers.css";

const WRITE: Readonly<Record<NumberForm, (amount: number, language: AppLanguage) => string>> = {
  seconds: writeSeconds,
  count: writeCount,
  estimate: writeCount,
  hour: writeHour,
};

/** Shows the numbers, or for a new reader how they begin. */
export function ReadingNumbers({ records }: { readonly records: ReadingRecords }): ReactNode {
  const say = useWords(companionWords);
  const [isOpen, setIsOpen] = useState(false);
  const [titleId, moreId] = [useId(), useId()];
  const { first, more } = chooseNumbers(records);
  return (
    <section className="companion-numbers" aria-labelledby={titleId}>
      <h2 className="companion-numbers-title" id={titleId}>
        {say("numbers.title")}
      </h2>
      {first.length === 0 ? <p>{say("numbers.beginning")}</p> : <NumberList numbers={first} />}
      {more.length > 0 && (
        <>
          <div id={moreId}>{isOpen && <NumberList numbers={more} />}</div>
          <Button
            aria-expanded={isOpen}
            aria-controls={moreId}
            onClick={() => {
              setIsOpen(!isOpen);
            }}
          >
            {say(isOpen ? "numbers.fewer" : "numbers.more")}
          </Button>
        </>
      )}
    </section>
  );
}

function NumberList({ numbers }: { readonly numbers: readonly ShownNumber[] }): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  return (
    <dl className="companion-number-list">
      {numbers.map(({ label, form, amount }) => {
        const number = WRITE[form](amount, language);
        return (
          <div key={label} className="companion-number">
            <dt>{say(label)}</dt>
            <dd>{form === "estimate" ? fillText(say("numbers.about"), { number }) : number}</dd>
          </div>
        );
      })}
    </dl>
  );
}
