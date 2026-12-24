// The three sliders of a tone: which colour, how strong, how light. Each line shows where it leads.
import { colourOf, type Tone, writeHex } from "@app/core/library";
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { nameOfHue } from "../colour-names.ts";
import { readerWords } from "../words.ts";
import { ColourSlider } from "./colour-slider.tsx";

interface ToneSlidersProps {
  readonly tone: Tone;
  readonly onChange: (tone: Tone) => void;
}

/** The stops of a line round the circle of colours. */
const CIRCLE = [0, 60, 120, 180, 240, 300, 360];

const hexOf = (tone: Tone): string => writeHex(colourOf(tone));

/** Draws the lightness first: it decides most whether a page can be read. */
export function ToneSliders({ tone, onChange }: ToneSlidersProps): ReactNode {
  const say = useWords(readerWords);
  const { hue, strength, lightness } = tone;
  /** On a line nearly black or white nobody would see where the colours lie. */
  const seen = Math.min(Math.max(lightness, 35), 75);
  const colour = hexOf(tone);
  return (
    <div className="reader-picker-sliders">
      <ColourSlider
        name={say("own.lightness")}
        value={lightness}
        max={100}
        says={`${String(lightness)} %`}
        track={[0, 25, 50, 75, 100].map((at) => hexOf({ ...tone, lightness: at }))}
        colour={colour}
        onChange={(next) => {
          onChange({ ...tone, lightness: next });
        }}
      />
      <ColourSlider
        name={say("own.hue")}
        value={hue}
        max={360}
        says={say(nameOfHue(hue))}
        track={CIRCLE.map((at) => hexOf({ hue: at, strength: 75, lightness: seen }))}
        colour={colour}
        onChange={(next) => {
          // A grey has no hue: whoever moves this one wants to see it.
          onChange({ ...tone, hue: next, strength: strength === 0 ? 40 : strength });
        }}
      />
      <ColourSlider
        name={say("own.strength")}
        value={strength}
        max={100}
        says={`${String(strength)} %`}
        track={[0, 50, 100].map((at) => hexOf({ hue, strength: at, lightness: seen }))}
        colour={colour}
        onChange={(next) => {
          onChange({ ...tone, strength: next });
        }}
      />
    </div>
  );
}
