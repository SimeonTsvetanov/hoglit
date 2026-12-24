// One line of the list of fonts in the sheet "Text".
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";

interface FontRowProps {
  readonly name: string;
  readonly isChosen: boolean;
  readonly onChoose: () => void;
}

/** Draws the name, and a tick behind that of the chosen font. */
export function FontRow({ name, isChosen, onChoose }: FontRowProps): ReactNode {
  return (
    <button type="button" className="reader-font" aria-pressed={isChosen} onClick={onChoose}>
      <span>{name}</span>
      {isChosen && <Icon name="tick" />}
    </button>
  );
}
