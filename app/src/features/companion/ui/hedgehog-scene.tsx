// The hedgehog in its boat, above the water of the screen.
import type { Age, Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import { openScreen } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { BOAT } from "../drawing.ts";
import type { Chosen } from "../wardrobe/worn.ts";
import { companionWords } from "../words.ts";
import { Hedgehog } from "./hedgehog.tsx";
import "./hedgehog-scene.css";

interface HedgehogSceneProps {
  readonly age: Age;
  /** How it feels. Lively when nothing else is said. */
  readonly mood?: Mood;
  /** What the reader has chosen for it to wear. */
  readonly chosen?: Chosen;
  /** Whether a tap on the hedgehog leads into its room. In the first run there is no way out of the steps yet. */
  readonly opensRoom?: boolean;
}

/**
 * Draws the hedgehog of an age. The boat rocks once when the screen opens and then rests; with less motion it never moves.
 *
 * Put it straight above `Water`: the front wave then covers the lower edge of the boat, and nothing else.
 */
export function HedgehogScene({
  age,
  mood,
  chosen,
  opensRoom = true,
}: HedgehogSceneProps): ReactNode {
  const say = useWords(companionWords);
  return (
    <div className="companion-scene">
      <img className="companion-boat" src={BOAT} alt="" />
      <Hedgehog
        className="companion-hedgehog"
        {...{ age, mood, chosen }}
        label={opensRoom ? undefined : say("screen.picture")}
      />
      {opensRoom && (
        <button
          type="button"
          className="companion-way-in"
          aria-label={[say("screen.picture"), say("room.open")].join(" ")}
          onClick={() => {
            openScreen("companion.room");
          }}
        />
      )}
    </div>
  );
}
