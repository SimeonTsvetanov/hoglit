// The hedgehog on the line that says that books are coming: a tap leads back to the window.
import type { ReactNode } from "react";
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { Hedgehog } from "../ui/hedgehog.tsx";
import { useCompanion } from "../use-companion.ts";
import { useBringingWords } from "./use-bringing-words.ts";
import { bringingWords } from "../later-words.ts";
import "./bringing-button.css";

/** Draws the button once its texts are there. */
export function BringingButton({ context }: PartProps): ReactNode {
  return useBringingWords() && <WayBack context={context} />;
}

/** Nothing until it is known how old the hedgehog is. */
function WayBack({ context }: PartProps): ReactNode {
  const say = useWords(bringingWords);
  const view = useCompanion(context);
  if (view.state !== "read") return null;
  const { records, outfit } = view;
  return (
    <button
      type="button"
      className="bringing-button"
      aria-label={say("again")}
      onClick={() => {
        openScreen("alert.bringing");
      }}
    >
      <Hedgehog
        className="bringing-button-picture"
        age={ageOf(levelOf(growthOf(records.sessions, records.earlierGrowth)))}
        chosen={outfit}
      />
    </button>
  );
}
