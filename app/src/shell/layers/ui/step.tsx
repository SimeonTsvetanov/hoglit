// The frame of one step of several, as in the first run: the heading over a picture on the water, and below it what the step
// asks for. Its styles are in step.css: all of it stays on one page, on a small phone as on a wide table.
import type { ReactNode } from "react";
import { IconButton, Water } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { Screen } from "./screen.tsx";

interface StepProps {
  /** The heading. A screen reader says it when the step opens. */
  readonly title: string;
  /** Which step it is: `StepDots`. It stands above the heading. */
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
  /** Leads to the step before, with an arrow beside the progress. Missing for the first one. */
  readonly onBack?: (() => void) | undefined;
  /** Something small at the end of the line of the progress, such as the choice of the language. */
  readonly corner?: ReactNode;
  /** Small print below all buttons. */
  readonly foot?: ReactNode;
}

/**
 * Draws a step. It has no Close: its buttons are the way out, one below the other and all as wide as each other. Give each step a `key`, or the next one would neither get the
 * focus nor be safe from the second tap of a double tap.
 *
 * @example
 * <Step title={say("name.title")} progress={progress} next={<Button kind="main">…</Button>} onBack={goBack}>
 *   …
 * </Step>
 */
export function Step(props: StepProps): ReactNode {
  const say = useWords(layersWords);
  const { title, progress, lead, picture, children, next, other, onBack, corner, foot } = props;
  return (
    <Screen
      title={title}
      hasClose={false}
      progress={progress}
      progressStart={onBack && <IconButton icon="back" label={say("back")} onClick={onBack} />}
      progressEnd={corner}
    >
      {lead !== undefined && <p className="screen-lead">{lead}</p>}
      {picture !== undefined && (
        <div className="screen-picture" data-scenery>
          {picture}
        </div>
      )}
      <Water>
        {children}
        <div className="screen-ways">
          {next}
          {other !== undefined && <div className="screen-other-ways">{other}</div>}
        </div>
        {foot !== undefined && <div className="screen-foot">{foot}</div>}
      </Water>
    </Screen>
  );
}
