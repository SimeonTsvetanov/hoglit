// The button of the app. Its styles are in button.css.
import type { ComponentProps, ReactNode } from "react";

interface ButtonProps extends Omit<ComponentProps<"button">, "className" | "style" | "type"> {
  /**
   * `"main"`: the one thing most readers want on this screen. A screen has at most one. `"danger"`: it deletes something, and
   * stands only in the alert that has asked first.
   */
  readonly kind?: "main" | "plain" | "danger";
}

/**
 * A button with the size, colours and focus ring of the look.
 *
 * It takes every property of a `<button>` except those that would give it another look: a new look then changes all
 * buttons at once. It is as wide as its text, or as the grid cell it stands in. `aria-pressed` shows a chosen one.
 *
 * @example
 * <Button kind="main" onClick={start}>{say("start")}</Button>
 */
export function Button({ kind = "plain", ...own }: ButtonProps): ReactNode {
  return <button {...own} type="button" className={`button button--${kind}`} />;
}
