// The line "Warm light" of the sheet "Text": a thumb for every percent, and four marks for whoever wants no more than that.
import type { ReadingSettings } from "@app/core/library";
import type { ReactNode } from "react";
import { Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { USUAL, WARM_LIGHTS } from "../text-steps.ts";
import { useRest } from "../use-rest.ts";
import { readerWords } from "../words.ts";
import { ColourSlider } from "./colour-slider.tsx";
import "./warm-light.css";

interface WarmLightRowProps {
  /** In percent, as it was chosen. */
  readonly chosen: number | undefined;
  readonly choose: (change: ReadingSettings) => void;
  readonly show: (change: ReadingSettings) => void;
}

/** The two ends of the line. */
const TRACK = ["var(--look-plain-light)", "var(--look-warm-light)"];

/** The page above goes with every movement of the thumb, and the choice is written when it rests. */
export function WarmLightRow({
  chosen = USUAL.warmLight,
  choose,
  show,
}: WarmLightRowProps): ReactNode {
  const say = useWords(readerWords);
  const rest = useRest();
  const change = (warmLight: number): void => {
    show({ warmLight });
    rest(() => {
      choose({ warmLight });
    });
  };
  const percent = `${String(chosen)} %`;
  return (
    <div className="reader-warm">
      <ColourSlider
        name={say("text.warm")}
        value={chosen}
        max={100}
        says={percent}
        isValueShown
        track={TRACK}
        colour={`color-mix(in srgb, var(--look-warm-light) ${String(chosen)}%, var(--look-plain-light))`}
        onChange={change}
      />
      <Segments<number>
        label={say("text.warm")}
        choices={WARM_LIGHTS.map(({ name, value }) => ({ value, text: say(name) }))}
        chosen={chosen}
        onChoose={change}
      />
    </div>
  );
}
