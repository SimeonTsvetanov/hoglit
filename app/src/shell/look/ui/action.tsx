// A button with a drawing and one word below it, for the few things that can be done with what is in hand. Its styles are in action.css.
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon.tsx";

interface ActionProps {
  readonly icon: IconName;
  readonly text: string;
  /** `true` when the word changes after a press, such as "Copied": then a screen reader says it. */
  readonly saysOutcome?: boolean;
  readonly onClick: () => void;
}

/**
 * Draws it. Several stand beside each other, five at most.
 *
 * @example
 * <Action icon="notes" text={say("note")} onClick={write} />
 */
export function Action({ icon, text, saysOutcome = false, onClick }: ActionProps): ReactNode {
  return (
    <button type="button" className="action" onClick={onClick}>
      <Icon name={icon} />
      <span role={saysOutcome ? "status" : undefined}>{text}</span>
    </button>
  );
}
