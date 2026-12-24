// The hedgehog in its boat, above the water of the screen.
import type { Age } from "@app/core/companion";
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { BOAT, drawingOf } from "../drawing.ts";
import { companionWords } from "../words.ts";
import "./hedgehog-scene.css";

/**
 * Draws the hedgehog of an age. A tap on it leads into its room. The boat rocks once when the screen opens and then rests; with less motion it never moves.
 *
 * Put it straight above `Water`: the front wave then covers the lower edge of the boat, and nothing else.
 */
export function HedgehogScene({ age }: { readonly age: Age }): ReactNode {
  const say = useWords(companionWords);
  return (
    <div className="companion-scene">
      <img className="companion-boat" src={BOAT} alt="" />
      <img className="companion-hedgehog" src={drawingOf(age)} alt="" />
      <button
        type="button"
        className="companion-way-in"
        aria-label={[say("screen.picture"), say("room.open")].join(" ")}
        onClick={() => {
          openScreen("companion.room");
        }}
      />
    </div>
  );
}
