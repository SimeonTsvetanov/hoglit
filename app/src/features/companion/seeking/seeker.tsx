// The hedgehog with its magnifying glass, beside the answer of a search. The glass really makes larger what lies under it: the same
// hedgehog is drawn once more in it, and seeking.css moves that one against the glass.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { type ReactNode, useId } from "react";
import type { SeekerProps } from "../../../shell/layers/index.ts";
import { drawingOf, toTheHead } from "../drawing.ts";
import { type FigureProps, HedgehogFigure } from "../ui/hedgehog.tsx";
import { useCompanion } from "../use-companion.ts";
import lens from "./lens.svg";
import { useDoing } from "./use-doing.ts";
import { useLoaded } from "./use-loaded.ts";
import "./seeking.css";

/** The eye over which the glass is drawn, and how many times larger what lies under it is seen. */
const EYE = { x: 250, y: 212 } as const;
const LARGER = 1.6;
/** What is under the eye stays where it is, all else moves away from it. */
const ROUND_THE_EYE = `translate(${String(EYE.x * (1 - LARGER))} ${String(EYE.y * (1 - LARGER))}) scale(${String(LARGER)})`;

/** A round window: a hat may stand out of it above, but the coat not below. */
const WINDOW = "M-200 -200H600V210H350A150 150 0 0 1 50 210H-200Z";

/** Draws it with the clothes that it wears now. Nothing until it is known how old it is. */
export function SeekingHedgehog({ context, doing, lookedFor }: SeekerProps): ReactNode {
  const view = useCompanion(context);
  const shown = useDoing(doing, lookedFor);
  if (view.state !== "read") return null;
  const { records, outfit } = view;
  const age = ageOf(levelOf(growthOf(records.sessions, records.earlierGrowth)));
  return <Seen age={age} chosen={outfit} doing={shown} />;
}

type SeenProps = Omit<FigureProps, "mood"> & Pick<SeekerProps, "doing">;

function Seen({ age, chosen, doing }: SeenProps): ReactNode {
  const [windowId, glassId] = [useId(), useId()];
  const canBeProud = useLoaded(drawingOf(age, "proud"));
  const mood = doing === "found" && canBeProud ? "proud" : "lively";
  const figure = <Head age={age} mood={mood} chosen={chosen} />;
  return (
    <svg className="seeking" viewBox="50 0 300 360" data-doing={doing}>
      <clipPath id={windowId}>
        <path d={WINDOW} />
      </clipPath>
      <clipPath id={glassId}>
        <circle cx={EYE.x} cy={EYE.y} r="52" />
      </clipPath>
      <circle className="seeking-ground" cx="200" cy="210" r="150" />
      <g clipPath={`url(#${windowId})`}>
        <g className="seeking-head">{figure}</g>
      </g>
      <g className="seeking-lens">
        <g clipPath={`url(#${glassId})`}>
          <circle className="seeking-ground" cx={EYE.x} cy={EYE.y} r="52" />
          <g className="seeking-seen">
            <g transform={ROUND_THE_EYE}>{figure}</g>
          </g>
        </g>
        <use href={`${lens}#lens`} />
      </g>
    </svg>
  );
}

/** The hedgehog, moved and sized so that its head is where the clothes are drawn: every age has its eyes in one place. */
function Head(figure: FigureProps): ReactNode {
  return (
    <g transform={`${toTheHead(figure.age)} translate(88 142)`}>
      <HedgehogFigure {...figure} />
    </g>
  );
}
