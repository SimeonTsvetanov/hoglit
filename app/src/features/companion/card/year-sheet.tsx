// The sheet with the picture of a year, to be shared. In January it begins with the year that has just ended.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Segments } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useLaterWords,
  useSayCount,
  useWords,
  writeCount,
  writeSeconds,
  writeShortMonth,
} from "../../../shell/words/index.ts";
import type { CompanionView } from "../companion-store.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { cardWords } from "./card-words.ts";
import { drawYear, type Told, type YearCard } from "./draw-year.ts";
import { isNightNow } from "./is-night-now.ts";
import { SharedPicture } from "./shared-picture.tsx";
import { ADDRESS } from "./write-texts.ts";
import { numbersOf, type YearNumbers, yearsWithBooks, yearToTell } from "./year-numbers.ts";

/** Opens the picture once its texts and the records are there. */
export function YearSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(cardWords);
  if (words === "missing") throw new Error("The texts of the picture did not load.");
  const view = useCompanion(context);
  if (words !== "there" || view.state === "reading") return null;
  return <Opened context={context} view={view} />;
}

function Opened({
  context,
  view,
}: PartProps & {
  readonly view: Exclude<CompanionView, { readonly state: "reading" }>;
}): ReactNode {
  const say = useWords(cardWords);
  if (view.state === "unreadable") {
    return (
      <Sheet title={say("year.title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  return (
    <Sheet title={say("year.title")} isTall>
      <Years context={context} view={view} />
    </Sheet>
  );
}

type ReadView = Extract<CompanionView, { readonly state: "read" }>;

/** The choice of the year, when there is one, and its picture. */
function Years({ context, view }: PartProps & { readonly view: ReadView }): ReactNode {
  const say = useWords(cardWords);
  const years = yearsWithBooks(view.records);
  const [chosen, setChosen] = useState(() => yearToTell(years, view.records.today));
  if (chosen === undefined) return <p className="card-note">{say("year.none")}</p>;
  return (
    <>
      {years.length > 1 && (
        <Segments
          label={say("year.choose")}
          choices={years.map((value) => ({ value, text: value }))}
          chosen={chosen}
          onChoose={setChosen}
        />
      )}
      <YearPicture key={chosen} context={context} view={view} year={chosen} />
    </>
  );
}

interface YearPictureProps extends PartProps {
  readonly view: ReadView;
  readonly year: string;
}

function YearPicture({ context, view, year }: YearPictureProps): ReactNode {
  const say = useWords(cardWords);
  const sayCompanion = useWords(companionWords);
  const numbers = numbersOf(view.records, year);
  const told = useTold(numbers);
  const [language] = useLanguage();
  const name = view.name ?? sayCompanion("screen.title");
  const card: YearCard = {
    age: ageOf(levelOf(growthOf(view.records.sessions, view.records.earlierGrowth))),
    mood: "proud",
    chosen: view.outfit,
    isNight: isNightNow(),
    who: fillText(say("year.who"), { name }),
    year,
    told,
    months: numbers.months.map((seconds, index) => {
      const month = `${year}-${String(index + 1).padStart(2, "0")}`;
      return { seconds, letter: writeShortMonth(month, language).slice(0, 1).toUpperCase() };
    }),
    motto: say("year.motto"),
    address: ADDRESS,
  };
  const all = told.map(({ number, what }) => `${number} ${what}`).join(", ");
  return (
    <SharedPicture
      context={context}
      name={`hoglit-${year}.jpg`}
      draw={() => drawYear(card)}
      alt={fillText(say("year.picture"), { who: card.who, year, all })}
      wait={fillText(say("year.wait"), { name })}
      note={say("year.note")}
    />
  );
}

/** The three numbers in words. Whoever has finished no book sees the longest row of days, and not a nought. */
function useTold({ seconds, days, books, row }: YearNumbers): readonly [Told, Told, Told] {
  const say = useWords(cardWords);
  const sayCount = useSayCount(cardWords);
  const [language] = useLanguage();
  return [
    { number: writeSeconds(seconds, language), what: say("year.time") },
    { number: writeCount(days, language), what: sayCount("year.days", days) },
    books > 0
      ? { number: writeCount(books, language), what: sayCount("year.books", books) }
      : { number: writeCount(row, language), what: sayCount("year.row", row) },
  ];
}
