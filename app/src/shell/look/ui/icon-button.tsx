// The round button with a drawing in place of a word, such as the X that closes. Its styles are in icon.css.
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./icon.tsx";

interface IconButtonProps extends Omit<
  ComponentProps<"button">,
  "aria-label" | "children" | "className" | "style" | "type"
> {
  readonly icon: IconName;
  /** What a screen reader says, and what shows when a mouse rests on it. */
  readonly label: string;
  /** `true` for one that stands beside a `Button`: as high as that. */
  readonly isLarge?: boolean;
}

/**
 * Draws the button. Only for what everybody knows by its sign; anything else is a `Button` with its word.
 *
 * @example
 * <IconButton icon="close" label={say("close")} onClick={close} />
 */
export function IconButton({ icon, label, isLarge = false, ...own }: IconButtonProps): ReactNode {
  return (
    <button
      {...own}
      type="button"
      className={`icon-button${isLarge ? " icon-button--large" : ""}`}
      aria-label={label}
      title={label}
    >
      <Icon name={icon} />
    </button>
  );
}
