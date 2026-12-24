// The X of a screen. All screens have the same, and only the one that was opened last shows it.
import type { ReactNode } from "react";
import { IconButton } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { useCurrentScreen } from "../current-screen.ts";
import { layersWords } from "../words.ts";

interface CloseButtonProps {
  /** What closes the screen: `close` of `useFrame`. */
  readonly onClick: () => void;
}

/**
 * Draws the X at the end of the heading. While another screen lies over this one or beside it, the X rests: its place stays
 * empty, so that nobody has to ask which of two to press, and it comes back when the other screen is closed.
 *
 * @example
 * const { first, close } = useFrame<HTMLHeadingElement>(true);
 * return <CloseButton onClick={close} />;
 */
export function CloseButton({ onClick }: CloseButtonProps): ReactNode {
  const say = useWords(layersWords);
  const { isTop } = useCurrentScreen();
  return (
    <IconButton
      icon="close"
      label={say("close")}
      data-rests={!isTop || undefined}
      onClick={onClick}
    />
  );
}
