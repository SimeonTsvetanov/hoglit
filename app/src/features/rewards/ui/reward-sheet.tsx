// One reward from near: its emblem, what it asks for, and how far the reader is or since when it is earned.
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { fillText, useLanguage, useWords, writeDay } from "../../../shell/words/index.ts";
import type { ShelvedReward } from "../cabinet.ts";
import { chosenReward } from "../chosen-reward.ts";
import { NAME_OF } from "../names.ts";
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
  const say = useWords(cabinetWords);
  const { sayHow } = useHowEarned();
  const { reward, isEarned } = shown;
  return (
    <Sheet title={say(NAME_OF[reward.code])}>
      <div className="one-reward">
        <Emblem of={`reward-${reward.code}`} isEarned={isEarned} />
        <p>{sayHow(reward)}</p>
        {isEarned ? <SinceWhen day={shown.day} /> : <HowFar shown={shown} />}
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
