// The frame of one step of several, as in the first run: a picture on the water, and below it what the step asks for.
import type { ReactNode } from "react";
import { Button, Water } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { Screen } from "./screen.tsx";

interface StepProps {
  /** The heading. A screen reader says it when the step opens. */
  readonly title: string;
  /** Which step it is, in words. It stands above the heading. */
  readonly progress: ReactNode;
  /** A sentence below the heading. */
  readonly lead?: string | undefined;
  /** Sits on the water. It is never the only one to say something. */
  readonly picture?: ReactNode;
  /** What the step asks for. */
  readonly children?: ReactNode;
  /** The main button, which leads on. */
  readonly next: ReactNode;
  /** Another way on. */
  readonly other?: ReactNode;
  /** Leads to the step before. Missing for the first one. */
  readonly onBack?: (() => void) | undefined;
}

/**
 * Draws a step. It has no Close: its buttons are the way out. Give each step a `key`, or the next one would neither get the
 * focus nor be safe from the second tap of a double tap.
 *
 * @example
 * <Step title={say("name.title")} progress={progress} next={<Button kind="main">…</Button>} onBack={goBack}>
 *   …
 * </Step>
 */
export function Step(props: StepProps): ReactNode {
  const say = useWords(layersWords);
  const { title, progress, lead, picture, children, next, other, onBack } = props;
  const hasOtherWays = other !== undefined || onBack !== undefined;
  return (
    <Screen title={title} hasClose={false} progress={progress}>
      {lead !== undefined && <p className="screen-lead">{lead}</p>}
      {picture !== undefined && <div className="screen-picture">{picture}</div>}
      <Water>
        {children}
        <div className="screen-ways">
          {next}
          {hasOtherWays && (
            <div className="screen-other-ways">
              {onBack && <Button onClick={onBack}>{say("back")}</Button>}
              {other}
            </div>
          )}
        </div>
      </Water>
    </Screen>
  );
}
