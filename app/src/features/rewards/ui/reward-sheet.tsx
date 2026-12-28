// One reward from near: its emblem, what it asks for, and how far the reader is or since when it is earned.
import type { RewardCode } from "@app/core/rewards";
import type { ReactNode } from "react";
import { carryReward, useRewardName } from "../../../shell/emblems/index.ts";
import {
  closeScreen,
  FailureNote,
  openScreen,
  type PartProps,
  Sheet,
  useHasScreen,
} from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeDay } from "../../../shell/words/index.ts";
import type { ShelvedReward } from "../cabinet.ts";
import { chosenReward } from "../chosen-reward.ts";
import { useCabinet } from "../use-cabinet.ts";
import { useHowEarned } from "../use-how-earned.ts";
import { useCabinetWords } from "../use-cabinet-words.ts";
import { cabinetWords } from "../words.ts";
import { Emblem } from "./emblem.tsx";
import { ProgressBar } from "./progress-bar.tsx";
import "./reward-sheet.css";

/** Shows the reward that was tapped once its texts are there. */
export function RewardSheet({ context }: PartProps): ReactNode {
  return useCabinetWords() && <ChosenReward context={context} />;
}

/** After a new start nobody has tapped one: then it is the one that is closest. */
function ChosenReward({ context }: PartProps): ReactNode {
  const say = useWords(cabinetWords);
  const view = useCabinet(context);
  if (view.state === "opening") return null; // for a moment: the heading is the name of the reward
  if (view.state === "unreadable") {
    return (
      <Sheet title={say("cabinet.title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  const code = chosenReward();
  const shown =
    view.rewards.find(({ reward }) => reward.code === code) ?? view.near[0] ?? view.rewards[0];
  return shown && <OneReward shown={shown} />;
}

function OneReward({ shown }: { readonly shown: ShelvedReward }): ReactNode {
  const sayName = useRewardName();
  const { sayHow } = useHowEarned();
  const { reward, isEarned } = shown;
  return (
    <Sheet title={sayName(reward.code)}>
      <div className="one-reward">
        {/* The box comes, with the drawing in it: a phone moves a box by itself, and a drawing it draws anew in every frame. */}
        <span className="one-reward-emblem">
          <Emblem of={`reward-${reward.code}`} isEarned={isEarned} />
        </span>
        <p>{sayHow(reward.code)}</p>
        {isEarned ? <SinceWhen day={shown.day} /> : <HowFar shown={shown} />}
        {isEarned && <ToRoom code={reward.code} />}
      </div>
    </Sheet>
  );
}

function SinceWhen({ day }: { readonly day: string | undefined }): ReactNode {
  const say = useWords(cabinetWords);
  const [language] = useLanguage();
  return (
    <p className="one-reward-state">
      {day === undefined
        ? say("earned")
        : fillText(say("earnedOn"), { day: writeDay(day, language, true) })}
    </p>
  );
}

/** Hangs it in the room. There it is in the hand already, and the places where it fits shine. */
function ToRoom({ code }: { readonly code: RewardCode }): ReactNode {
  const say = useWords(cabinetWords);
  if (!useHasScreen("companion.room")) return null;
  return (
    <Button
      onClick={() => {
        closeScreen("sheet.reward");
        closeScreen("main.rewards"); // or it would lie over the room, whose layer is lower
        openScreen("companion.room");
        carryReward(code);
      }}
    >
      {say("toRoom")}
    </Button>
  );
}

function HowFar({ shown }: { readonly shown: ShelvedReward }): ReactNode {
  const say = useWords(cabinetWords);
  const done = useHowEarned().sayDone(shown);
  if (done === undefined) return <p className="one-reward-state">{say("notYet")}</p>;
  return (
    <>
      <ProgressBar share={shown.share} />
      <p className="one-reward-state">{done}</p>
    </>
  );
}
