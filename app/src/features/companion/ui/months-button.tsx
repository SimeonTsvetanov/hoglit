// The way from the hedgehog to the calendar of days with a book, which is another module.
import type { ReactNode } from "react";
import { openScreen, useHasScreen } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { companionWords } from "../words.ts";

/** Opens the calendar. Not there while its module is off. */
export function MonthsButton(): ReactNode {
  const say = useWords(companionWords);
  if (!useHasScreen("main.stats")) return null;
  return (
    <Button
      onClick={() => {
        openScreen("main.stats");
      }}
    >
      {say("numbers.months")}
    </Button>
  );
}
