// The screen of the hedgehog: the hedgehog on the water, how far it has grown, and what the reader has read.
import { ageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import {
  FailureNote,
  openScreen,
  type PartProps,
  Screen,
  type ScreenName,
} from "../../../shell/layers/index.ts";
import { Button, Water } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { growthNow } from "../next-step.ts";
import { todayOf } from "../today.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import { CompanionName } from "./companion-name.tsx";
import { DayLine } from "./day-bar.tsx";
import { GrowthNow } from "./growth-now.tsx";
import { HedgehogScene } from "./hedgehog-scene.tsx";
import { MonthsButton } from "./months-button.tsx";
import { ReadingNumbers } from "./reading-numbers.tsx";

/** Shows the hedgehog. Everything on it is worked out from what was read, so it is the same after every start. */
export function CompanionScreen({ context }: PartProps): ReactNode {
  const say = useWords(companionWords);
  const view = useCompanion(context);
  if (view.state === "reading") return null; // for a moment: a level that jumps up at once would look like a mistake
  if (view.state === "unreadable") {
    return (
      <Screen title={say("screen.title")}>
        <FailureNote failure={view.failure} />
      </Screen>
    );
  }
  const { name, records, goal, failure, outfit } = view;
  const growth = growthNow(records);
  const today = todayOf(records, goal);
  return (
    <Screen title={name ?? say("screen.title")}>
      {failure && <FailureNote failure={failure} />}
      <HedgehogScene age={ageOf(growth.level)} mood={today.mood} chosen={outfit} />
      <Water>
        <DayLine today={today} />
        <GrowthNow growth={growth} />
        <Way to="companion.room" label={say("room.open")} />
        <Way to="sheet.by-hand" label={say("time.add")} />
        <CompanionName context={context} name={name} />
        <ReadingNumbers records={records} />
        <MonthsButton />
        <Way to="sheet.wardrobe" label={say("numbers.wardrobe")} />
        <Way to="companion.finds" label={say("numbers.finds")} />
        <Way to="sheet.year" label={say("numbers.year")} />
        <Way to="sheet.card" label={say("numbers.card")} />
      </Water>
    </Screen>
  );
}

interface WayProps {
  readonly to: ScreenName;
  readonly label: string;
}

/** A button to another screen or sheet. */
function Way({ to, label }: WayProps): ReactNode {
  return (
    <Button
      onClick={() => {
        openScreen(to);
      }}
    >
      {label}
    </Button>
  );
}
