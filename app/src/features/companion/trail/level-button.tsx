// The level on the screen of the hedgehog. A tap leads to the growth trail (docs/SPEC.md, S-057).
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { companionWords } from "../words.ts";
import "./level-button.css";

/** Writes the level, with an arrow that says that it leads somewhere. */
export function LevelButton({ level }: { readonly level: number }): ReactNode {
  const say = useWords(companionWords);
  return (
    <button
      type="button"
      className="companion-level"
      onClick={() => {
        openScreen("main.growth");
      }}
    >
      {fillText(say("growth.level"), { level: String(level) })}
      <Icon name="onward" />
    </button>
  );
}
