// The hedgehog in parts: a body that leans, arms that pull, a head that nods, and a face that shows how hard it is. It wears what the
// reader has chosen, as everywhere.
import type { Age } from "@app/core/companion";
import type { ReactNode } from "react";
import { drawingOfClothes } from "../wardrobe/drawn-clothes.ts";
import { type Chosen, wornBy } from "../wardrobe/worn.ts";
import { part } from "./find-parts.ts";
import { CUTS, FACE, lookOf } from "./pictures.ts";

/** Every part has the same sheet, a little larger than the hedgehog. */
const SHEET = { x: -20, y: -20, width: 440, height: 440 } as const;

const ARM = { fill: "none", strokeWidth: 30, strokeLinecap: "round" } as const;

/** Who brings the book. */
export interface FigureProps {
  readonly age: Age;
  readonly chosen: Chosen;
}

interface WholeFigureProps extends FigureProps {
  /** What it has on its head over its clothes, drawn where they are. */
  readonly onHead?: ReactNode;
}

/** Draws all of it but the paws, which hold what is drawn over it. */
export function Figure({ age, chosen, onHead }: WholeFigureProps): ReactNode {
  const { body, head, headAt, sleeve } = CUTS[age];
  return (
    <g {...part("body")}>
      <image href={body} {...SHEET} />
      <path {...part("armA")} stroke={sleeve} {...ARM} />
      <path {...part("armB")} stroke={sleeve} {...ARM} />
      <g {...part("head")}>
        <g transform={headAt}>
          <image href={head} {...SHEET} />
          <g {...part("face")}>
            <image href={FACE.face} {...SHEET} />
            <g {...part("eyes")}>
              <image href={FACE.eyes} {...SHEET} />
            </g>
            <use {...part("strain")} href={lookOf("strain")} />
            <use {...part("glad")} href={lookOf("glad")} />
            <use {...part("smile")} href={lookOf("smile")} />
            <use {...part("teeth")} href={lookOf("teeth")} />
            <use {...part("laugh")} href={lookOf("laugh")} />
          </g>
          {wornBy(age, chosen).map((code) => (
            <use key={code} href={drawingOfClothes(code)} />
          ))}
          {onHead}
        </g>
      </g>
    </g>
  );
}

/** Draws the paws. They belong over the rope or the rod. */
export function Paws(): ReactNode {
  return (
    <g {...part("paws")}>
      <use {...part("pawA")} href={lookOf("paw")} />
      <use {...part("pawB")} href={lookOf("paw")} />
    </g>
  );
}
