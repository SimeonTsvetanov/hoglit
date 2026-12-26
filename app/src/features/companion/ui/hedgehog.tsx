// The hedgehog with all that it wears. Every place that shows it draws it with this.
import type { Age, Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import { drawingOf, headOf } from "../drawing.ts";
import { drawingOfClothes } from "../wardrobe/drawn-clothes.ts";
import { type Chosen, wornBy } from "../wardrobe/worn.ts";
import "./hedgehog.css";

/** The sheet of the drawings. */
const WIDTH = 304;
const HEIGHT = 376;
/** Where on the older, larger sheet it lies: the clothes are drawn for that one. */
export const ON_THE_LARGER_SHEET = "translate(-88 -142)";

/** Who is drawn. */
export interface FigureProps {
  readonly age: Age;
  /** How it feels. Lively when nothing else is said. */
  readonly mood?: Mood | undefined;
  /** What the reader has chosen for it. Without it, it wears what belongs to its age. */
  readonly chosen?: Chosen | undefined;
}

interface HedgehogProps extends FigureProps {
  readonly className: string;
  /** What a screen reader says. Without it the picture says nothing that stands beside it. */
  readonly label?: string | undefined;
}

/** Draws the hedgehog as large as the class says. A tall hat reaches over the upper edge. */
export function Hedgehog({ className, label, ...figure }: HedgehogProps): ReactNode {
  return (
    <svg
      className={`hedgehog ${className}`}
      viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      <HedgehogFigure {...figure} />
    </svg>
  );
}

/** Draws the hedgehog into a drawing whose sheet has the measures of its own. */
export function HedgehogFigure({ age, mood, chosen = {} }: FigureProps): ReactNode {
  return (
    <>
      <image href={drawingOf(age, mood)} width={WIDTH} height={HEIGHT} />
      <g transform={ON_THE_LARGER_SHEET}>
        <g transform={headOf(age, mood)}>
          {wornBy(age, chosen).map((code) => (
            <use key={code} href={drawingOfClothes(code)} />
          ))}
        </g>
      </g>
    </>
  );
}
