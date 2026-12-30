// The second step: the format, and for which screen the pictures and the cover are made right.
import { type Screen, SCREENS, type Target, TARGET_FORMATS } from "@app/core/convert";
import { type ReactNode, useId, useState } from "react";
import { Button, Icon, Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type Choice, FIRST_CHOICE } from "../choice.ts";
import type { SourceBook } from "../open-source.ts";
import { sheetWords } from "../words.ts";
import { BookLine } from "./book-line.tsx";

/** So many formats are seen at once. The others come with a press: most readers need one of the first. */
const SEEN_AT_ONCE = 3;

interface AskFormatProps {
  readonly book: SourceBook;
  readonly choice: Choice;
  readonly onChoose: (choice: Choice) => void;
  readonly onStart: () => void;
  readonly onOther: () => void;
}

/** Asks for both. Everything has an answer from the beginning, so one press is enough. */
export function AskFormat({ book, choice, onChoose, onStart, onOther }: AskFormatProps): ReactNode {
  const say = useWords(sheetWords);
  const { hasPictures } = TARGET_FORMATS[choice.target];
  return (
    <div className="converter">
      <BookLine book={book} />
      {book.isOneOfMany && <p className="converter-note">{say("one.at.a.time")}</p>}
      {book.medium === "text" && book.isTextAlone && <p className="converter-note">{say("pdf")}</p>}
      {book.medium === "audio" && <p className="converter-note">{say("sound")}</p>}
      <Formats
        targets={book.targets}
        chosen={choice.target}
        onChoose={(target) => {
          // What was chosen for the pictures holds again as soon as the format can have some.
          onChoose({ target, repairFor: choice.repairFor ?? FIRST_CHOICE.repairFor });
        }}
      />
      {hasPictures && (
        <Repair
          chosen={choice.repairFor}
          onChoose={(repairFor) => {
            onChoose({ ...choice, repairFor });
          }}
        />
      )}
      <div className="converter-start">
        <Button kind="main" onClick={onStart}>
          {say("start")}
        </Button>
      </div>
      <Button onClick={onOther}>{say("other")}</Button>
    </div>
  );
}

interface FormatsProps {
  readonly targets: readonly Target[];
  readonly chosen: Target;
  readonly onChoose: (target: Target) => void;
}

function Formats({ targets, chosen, onChoose }: FormatsProps): ReactNode {
  const say = useWords(sheetWords);
  const nameId = useId();
  const [isWhole, setIsWhole] = useState(targets.indexOf(chosen) >= SEEN_AT_ONCE);
  const shown = isWhole ? targets : targets.slice(0, SEEN_AT_ONCE);
  return (
    <section className="converter-question">
      <h2 id={nameId}>{say("format")}</h2>
      <div className="converter-formats" role="group" aria-labelledby={nameId}>
        {shown.map((target) => (
          <button
            key={target}
            type="button"
            className="converter-format"
            aria-pressed={target === chosen}
            onClick={() => {
              onChoose(target);
            }}
          >
            <span>
              <strong>{say(target)}</strong>
              <span className="converter-note">{say(`${target}.note`)}</span>
            </span>
            {target === chosen && <Icon name="tick" />}
          </button>
        ))}
        {shown.length < targets.length && (
          <button
            type="button"
            className="converter-format converter-more"
            onClick={() => {
              setIsWhole(true);
            }}
          >
            {say("format.more")}
            <Icon name="add" />
          </button>
        )}
      </div>
    </section>
  );
}

interface RepairProps {
  readonly chosen: Screen | undefined;
  readonly onChoose: (screen: Screen | undefined) => void;
}

function Repair({ chosen, onChoose }: RepairProps): ReactNode {
  const say = useWords(sheetWords);
  const [repairId, screenId] = [useId(), useId()];
  // What was chosen before a "No" is still there after the next "Yes".
  const [last, setLast] = useState(chosen ?? FIRST_CHOICE.repairFor);
  const choose = (screen: Screen): void => {
    setLast(screen);
    onChoose(screen);
  };
  return (
    <section className="converter-question">
      <div className="converter-repair">
        <h2 id={repairId}>{say("repair")}</h2>
        <Segments
          labelledBy={repairId}
          isSmall
          choices={[
            { value: true, text: say("yes") },
            { value: false, text: say("no") },
          ]}
          chosen={chosen !== undefined}
          onChoose={(isOn) => {
            onChoose(isOn ? last : undefined);
          }}
        />
      </div>
      <p className="converter-note">{say("repair.note")}</p>
      {chosen !== undefined && (
        <>
          <h3 id={screenId}>{say("screen")}</h3>
          <Segments
            labelledBy={screenId}
            choices={SCREENS.map((screen) => ({ value: screen, text: say(screen) }))}
            chosen={chosen}
            onChoose={choose}
          />
          <p className="converter-note" role="status">
            {say(`${chosen}.note`)}
          </p>
        </>
      )}
    </section>
  );
}
