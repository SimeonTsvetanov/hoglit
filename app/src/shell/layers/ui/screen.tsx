// The frame of a screen. An alert has its own (alert.tsx), and so has the reading screen.
import { type ReactNode, useId, useState } from "react";
import { IconButton } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { useCurrentScreen } from "../current-screen.ts";
import { HOME_SCREENS, LEFT_HOME } from "../screen-list.ts";
import { useFrame } from "../use-frame.ts";
import { layersWords } from "../words.ts";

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
  /** A small line above the heading, for a screen that is one step of several: see `Step`. */
  readonly progress?: ReactNode;
  readonly children: ReactNode;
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
  progress,
  children,
}: ScreenProps): ReactNode {
  const say = useWords(layersWords);
  const { name, isTop, hasTwoPages } = useCurrentScreen();
  const [wasTop, setWasTop] = useState(isTop);
  if (isTop && !wasTop) setWasTop(true);
  const isHome = HOME_SCREENS.includes(name) || (hasTwoPages && name === LEFT_HOME);
  const canClose = hasClose && !isHome;
  const [titleId, progressId] = [useId(), useId()];
  const isStep = progress !== undefined;
  const { first, close } = useFrame<HTMLHeadingElement>(canClose);
  const head = (
    <div className="screen-head">
      <h1
        id={titleId}
        className="screen-title"
        tabIndex={-1}
        ref={first}
        aria-describedby={isStep ? progressId : undefined}
      >
        {title}
      </h1>
      {wasTop && beside}
      {canClose && <IconButton icon="close" label={say("close")} onClick={close} />}
    </div>
  );
  return (
    // `data-step` lets the guard of double taps know it: one step stands in the place of another.
    <section className="screen" aria-labelledby={titleId} data-step={isStep ? "" : undefined}>
      {canClose && <div className="screen-bar">{head}</div>}
      <div className={isStep ? "screen-content screen-step" : "screen-content"}>
        {isStep && (
          <p id={progressId} className="screen-progress">
            {progress}
          </p>
        )}
        {!canClose && head}
        {children}
      </div>
    </section>
  );
}
