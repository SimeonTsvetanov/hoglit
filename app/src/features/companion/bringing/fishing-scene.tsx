// The scene with the rod: faint books swim below the dock, and the one of the reader takes the bookmark on the hook.
import type { ReactNode } from "react";
import { Backdrop } from "./backdrop.tsx";
import { BookProp } from "./book-prop.tsx";
import { Figure, Paws } from "./figure.tsx";
import { part } from "./find-parts.ts";
import { LiftedBook } from "./lifted-book.tsx";
import { COLOURS, thingOf } from "./pictures.ts";
import type { SceneProps } from "./scene-props.ts";
import { HEIGHT, type Stage, waveAt } from "./stage.ts";

/** How long a wave of the water is. */
export const WAVE = 120;

/** Where the light falls into the water, as parts of the width. */
const BEAMS = [0.12, 0.36, 0.7];
const SWIMMERS = Array.from({ length: 13 }, (_, at) => at);
const ROUND = { fill: "none", strokeLinecap: "round" } as const;

/** Draws the scene as it is before anything moves. */
export function FishingScene({ stage, book, ...figure }: SceneProps): ReactNode {
  const place = `translate(${String(stage.dock)} ${String(stage.y)})`;
  return (
    <>
      <Backdrop stage={stage} />
      <Deep stage={stage} book={book} />
      <use href={thingOf("posts")} transform={place} />
      <path
        {...part("surface")}
        d={waveAt(stage, stage.sea, 7, WAVE)}
        className="bringing-foam"
        strokeWidth="3"
        {...ROUND}
      />
      <g {...part("rings")} className="bringing-foam" fill="none" strokeWidth="2.5">
        <ellipse rx="22" ry="5" />
        <ellipse rx="22" ry="5" />
      </g>
      <path {...part("line")} stroke={COLOURS.line} strokeWidth="2" fill="none" />
      <use {...part("float")} href={thingOf("float")} />
      <use href={thingOf("dock")} transform={place} />
      <Figure {...figure} />
      <path {...part("rodEdge")} stroke={COLOURS.rodEdge} strokeWidth="7" {...ROUND} />
      <path {...part("rod")} stroke={COLOURS.rod} strokeWidth="3" {...ROUND} />
      <Paws />
      <LiftedBook book={book} />
      <use {...part("surprise")} href={thingOf("surprise")} />
    </>
  );
}

/** Everything below the water. */
function Deep({ stage, book }: Pick<SceneProps, "stage" | "book">): ReactNode {
  return (
    <>
      {BEAMS.map((at) => (
        <path key={at} d={beamAt(stage, at)} className="bringing-beam" />
      ))}
      <g {...part("swimmers")} className="bringing-swimmers">
        {SWIMMERS.slice(0, stage.width > 600 ? 13 : 7).map((at) => (
          <g key={at} opacity={0.14 + (at % 3) * 0.07}>
            <use href={thingOf("swimmer")} />
            <use href={thingOf("swimmer-tail")} x="-19" />
          </g>
        ))}
      </g>
      <g {...part("biter")}>
        <g transform="translate(0 62)">
          <BookProp book={book} />
        </g>
        <use {...part("fin")} href={thingOf("fin")} />
      </g>
      <path {...part("deepLine")} className="bringing-foam" strokeWidth="1.8" fill="none" />
      <use {...part("hook")} href={thingOf("hook")} />
      <path
        {...part("rim")}
        d={`${waveAt(stage, stage.sea, 7, WAVE)}V${String(stage.sea + 8)}H-500Z`}
        className="bringing-rim"
      />
    </>
  );
}

const beamAt = ({ width, sea }: Stage, at: number): string => {
  const deep = String(HEIGHT - sea);
  return `M${String(width * at)} ${String(sea)}h34l-70 ${deep}h-70Z`;
};
