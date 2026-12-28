// The frame of a screen. An alert has its own (alert.tsx), and so has the reading screen.
import { type ReactNode, useId, useState } from "react";
import { useCurrentScreen } from "../current-screen.ts";
import { HOME_SCREENS, LEFT_HOME } from "../screen-list.ts";
import { scrollWithKeys } from "../scroll-with-keys.ts";
import { useFrame } from "../use-frame.ts";
import { CloseButton } from "./close-button.tsx";

interface ScreenProps {
  /** The heading. A screen reader says it when the screen opens. */
  readonly title: string;
  /** `false` for a screen with its own way out, such as the first run. Escape then does nothing either. */
  readonly hasClose?: boolean;
  /**
   * Something small at the end of the line of the heading, such as a button. It goes below where both have no room. It is
   * drawn, and its code loaded, once the screen has been on top: the shelf below the first run does without it.
   */
  readonly beside?: ReactNode;
  /** `false` where what stands `beside` tells the eye which screen this is. A screen reader still hears the heading. */
  readonly isTitleSeen?: boolean;
  /** `true` for a screen of many things side by side, such as covers: it uses more of a wide window than a text may. */
  readonly isWide?: boolean;
  /** `true` when nothing in it can be pressed: then the content takes the focus itself, so that the arrow keys scroll it. */
  readonly isToRead?: boolean;
  /** A small line above the heading, for a screen that is one step of several: see `Step`. */
  readonly progress?: ReactNode;
  /** What stands before and behind the progress in its line, such as the way back and a small choice: see `Step`. */
  readonly progressStart?: ReactNode;
  readonly progressEnd?: ReactNode;
  readonly children: ReactNode;
}

interface StepTopProps {
  /** Names the progress, for the heading that it describes. */
  readonly id: string;
  readonly progress: ReactNode;
  /** What stands before the progress, and what stands at the end of its line. */
  readonly at: readonly [start: ReactNode, end: ReactNode];
}

/** The line above the heading of a step. */
function StepTop({ id, progress, at: [start, end] }: StepTopProps): ReactNode {
  return (
    <div className="screen-step-top">
      {start}
      <p id={id} className="screen-progress">
        {progress}
      </p>
      {end !== undefined && <div className="screen-step-end">{end}</div>}
    </div>
  );
}

/**
 * Draws the frame of a screen: the heading, which gets the focus, beside it an X that closes, and below them the content,
 * which scrolls. A home screen has no X: it is always there, and its heading scrolls with the rest.
 *
 * @example
 * export function NotesScreen(): ReactNode {
 *   const say = useWords(notesWords);
 *   return (
 *     <Screen title={say("title")}>
 *       <p>{say("empty")}</p>
 *     </Screen>
 *   );
 * }
 */
export function Screen({
  title,
  hasClose = true,
  beside,
  isTitleSeen = true,
  isWide = false,
  isToRead = false,
  progress,
  progressStart,
  progressEnd,
  children,
}: ScreenProps): ReactNode {
  const { name, isTop, hasLeftHome } = useCurrentScreen();
  const [wasTop, setWasTop] = useState(isTop);
  if (isTop && !wasTop) setWasTop(true);
  const isHome = HOME_SCREENS.includes(name) || (hasLeftHome && name === LEFT_HOME);
  const canClose = hasClose && !isHome;
  const [titleId, progressId] = [useId(), useId()];
  const isStep = progress !== undefined;
  const { first, close } = useFrame<HTMLHeadingElement>(canClose);
  const head = (
    <div className="screen-head">
      <h1
        id={titleId}
        className="screen-title"
        data-unseen={isTitleSeen ? undefined : ""}
        tabIndex={-1}
        ref={first}
        aria-describedby={isStep ? progressId : undefined}
      >
        {title}
      </h1>
      {wasTop && beside}
      {canClose && <CloseButton onClick={close} />}
    </div>
  );
  return (
    // `data-step` lets the guard of double taps know it: one step stands in the place of another.
    <section
      className="screen"
      aria-labelledby={titleId}
      data-step={isStep ? "" : undefined}
      data-wide={isWide || undefined}
    >
      {canClose && <div className="screen-bar">{head}</div>}
      <div
        className={isStep ? "screen-content screen-step" : "screen-content"}
        {...(isToRead && scrollWithKeys(titleId))}
      >
        {!canClose && head}
        {isStep && (
          // Drawn above the heading (../step.css). Behind it here, because the heading has the focus, and Tab goes on from there.
          <StepTop id={progressId} progress={progress} at={[progressStart, progressEnd]} />
        )}
        {children}
      </div>
    </section>
  );
}
