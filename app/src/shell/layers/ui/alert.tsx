// The frame of an alert: a question before something that cannot be taken back, or a message that has to be read first.
import { type ReactNode, useId } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { useFrame } from "../use-frame.ts";
import { layersWords } from "../words.ts";

/** What the reader is asked to allow. */
interface AlertAction {
  /** One verb that says what happens, such as "Remove". Never "Yes" or "OK". */
  readonly label: string;
  /** Called after the alert has closed. */
  readonly onClick: () => void;
  /** `"danger"`: it deletes something, and its button has the colour that says so. `"main"`: it is what we advise. */
  readonly kind?: "danger" | "main";
}

interface AlertProps {
  /** The question or the message. */
  readonly title: string;
  /** What follows from it, in a sentence or two. A screen reader says it after the title. */
  readonly children: ReactNode;
  /** What only some readers want to know first. It stands below the buttons, because the first of them has the focus. */
  readonly more?: ReactNode;
  /** Without one the alert only tells something, and its single button closes it. */
  readonly action?: AlertAction;
}

/**
 * Draws an alert. It belongs to a screen of the layer `alert`, which lies over everything; until it is answered, nothing
 * else can be pressed or reached with a key.
 *
 * Its first button leaves everything as it is and has the focus. Back and Escape do the same as that button. For what can
 * be undone, act at once and offer Undo instead: too many questions, and nobody reads them.
 *
 * @remarks
 * Not a `<dialog>`: the browser closes that by itself at Escape and, on Android, at Back, and the history would still have
 * an entry for it. Everything below an alert is `inert`, which keeps focus, fingers and screen readers out just as well.
 *
 * @example
 * // "alert.leave-notes" in the slots of the module, opened with openScreen("alert.leave-notes", { bookId }).
 * export function LeaveNotesAlert(): ReactNode {
 *   const say = useWords(notesWords);
 *   return (
 *     <Alert title={say("leave.title")} action={{ label: say("leave.discard"), onClick: discard }}>
 *       <p>{say("leave.text")}</p>
 *     </Alert>
 *   );
 * }
 */
export function Alert({ title, children, more, action }: AlertProps): ReactNode {
  const say = useWords(layersWords);
  const { first, close } = useFrame<HTMLButtonElement>(true);
  const titleId = useId();
  const textId = useId();
  return (
    <div className="alert">
      <div
        className="alert-panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
      >
        <h1 id={titleId} className="alert-title">
          {title}
        </h1>
        <div id={textId} className="alert-text">
          {children}
        </div>
        <div className="alert-buttons">
          <Button ref={first} onClick={close}>
            {say(action === undefined ? "close" : "cancel")}
          </Button>
          {action && (
            <Button
              kind={action.kind ?? "plain"}
              onClick={() => {
                // First, as in the first run: nobody waits here for a save, and what the action opens lies on top.
                close();
                action.onClick();
              }}
            >
              {action.label}
            </Button>
          )}
        </div>
        {more}
      </div>
    </div>
  );
}
