// The section of the goal in Settings: how many minutes a day fill the bar beside the hedgehog.
import { GOALS } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Section, Slider } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { keepGoal } from "../goal.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import "./goal-section.css";

/** Shows the goal in words and a line to move it. It is kept when the handle is let go. */
export function GoalSection({ context }: PartProps): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const view = useCompanion(context);
  const [held, setHeld] = useState<number>();
  const [failure, setFailure] = useState<Failure>();
  if (view.state === "reading") return null;
  if (view.state === "unreadable") {
    return (
      <Section title={say("goal.title")}>
        <FailureNote failure={view.failure} />
      </Section>
    );
  }
  const goal = held ?? view.goal;
  const text = fillText(say("goal.perDay"), { time: writeMinutes(goal, language) });
  return (
    <Section title={say("goal.title")}>
      <p className="companion-goal-now">{text}</p>
      <Slider
        label={say("goal.title")}
        valueText={text}
        max={GOALS.most - GOALS.least} // the line begins at 0, and the goals with the least one
        step={GOALS.step}
        value={goal - GOALS.least}
        onHold={(at) => {
          setHeld(at === undefined ? undefined : at + GOALS.least);
        }}
        onMove={(at) => {
          setFailure(undefined); // so that the same note, when it comes again, is read out again
          void keepGoal(context, at + GOALS.least).then(setFailure);
        }}
      />
      <p>{say("goal.meaning")}</p>
      {failure && <FailureNote failure={failure} />}
    </Section>
  );
}
