// The way from the shelf to the hedgehog: its small picture and its level.
import { ageOf } from "@app/core/companion";
import type { ReactNode } from "react";
import { openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { drawingOf } from "../drawing.ts";
import { fillText } from "../fill-text.ts";
import { growthNow } from "../next-step.ts";
import { useCompanion } from "../use-companion.ts";
import { companionWords } from "../words.ts";
import "./shelf-button.css";

/** Opens the screen of the hedgehog. Not there until the level is known, and not when the storage cannot tell it. */
export function ShelfButton({ context }: PartProps): ReactNode {
  const say = useWords(companionWords);
  const view = useCompanion(context);
  if (view.state !== "read") return null;
  const level = growthNow(view.records).level;
  const shown = { name: view.name ?? say("screen.title"), level: String(level) };
  return (
    <button
      type="button"
      className="companion-shelf-button"
      aria-label={fillText(say("shelf.button"), shown)}
      onClick={() => {
        openScreen("main.companion");
      }}
    >
      <img className="companion-shelf-picture" src={drawingOf(ageOf(level))} alt="" />
      <span>{fillText(say("growth.level"), shown)}</span>
    </button>
  );
}
