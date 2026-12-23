// The frame of every screen.
import { type ReactNode, type RefObject, useEffect, useEffectEvent, useId, useRef } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { closeScreen, HOME_SCREENS } from "../address.ts";
import { useCurrentScreen } from "../current-screen.ts";
import { layersWords } from "../words.ts";

interface ScreenProps {
  /** The heading. A screen reader says it when the screen opens. */
  readonly title: string;
  /** `false` for a screen with its own way out, such as the first run. Escape then does nothing either. */
  readonly hasClose?: boolean;
  readonly children: ReactNode;
}

/**
 * Draws the frame of a screen: the heading, which gets the focus, the content, which scrolls, and below it a Close
 * button, always within reach of the thumb. A home screen has no Close: it is always there.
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
export function Screen({ title, hasClose = true, children }: ScreenProps): ReactNode {
  const say = useWords(layersWords);
  const { name } = useCurrentScreen();
  const canClose = hasClose && !HOME_SCREENS.includes(name);
  const titleId = useId();
  const close = (): void => {
    closeScreen(name);
  };
  const heading = useFocusAtFirst();
  useCloseOnEscape(canClose, close);
  return (
    <section className="screen" aria-labelledby={titleId}>
      <div className="screen-content">
        <h1 id={titleId} className="screen-title" tabIndex={-1} ref={heading}>
          {title}
        </h1>
        {children}
      </div>
      {canClose && (
        <div className="screen-foot">
          <Button onClick={close}>{say("close")}</Button>
        </div>
      )}
    </section>
  );
}

/** Gives the focus to the heading once, when it is first drawn. */
function useFocusAtFirst(): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null);
  const { takesFocus } = useCurrentScreen();
  // An event and not a dependency: when the screen above closes, the focus belongs to what opened it, not to the heading.
  const focusAtFirst = useEffectEvent(() => {
    // Without a holder it was on the stand-in, which this screen has just replaced: on its Close button, say.
    const isLost = document.activeElement === document.body;
    if (takesFocus || isLost) ref.current?.focus();
  });
  useEffect(() => {
    focusAtFirst();
  }, []);
  return ref;
}

/** Closes the top screen with Escape, unless something in it has used the key itself (`preventDefault`). */
function useCloseOnEscape(canClose: boolean, close: () => void): void {
  const { isTop } = useCurrentScreen();
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // Escape also ends the choice of a word on a keyboard for Japanese or Chinese (`isComposing`). `repeat`: a key held
    // down closes one screen and not all of them.
    const isMeantForUs =
      event.key === "Escape" && !event.defaultPrevented && !event.isComposing && !event.repeat;
    if (!isMeantForUs || !isTop || !canClose) return;
    event.preventDefault(); // because the screen below is the top one before this same key press has ended
    close();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      onKeyDown(event);
    };
    document.addEventListener("keydown", listener);
    return () => {
      document.removeEventListener("keydown", listener);
    };
  }, []);
}
