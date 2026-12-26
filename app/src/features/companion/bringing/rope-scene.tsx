// The scene with the rope: the book comes over the sea on a raft, and the rope goes round a post on the dock.
import type { ReactNode } from "react";
import { Backdrop } from "./backdrop.tsx";
import { BookProp } from "./book-prop.tsx";
import { Figure, Paws } from "./figure.tsx";
import { part } from "./find-parts.ts";
import { LiftedBook } from "./lifted-book.tsx";
import { COLOURS, thingOf } from "./pictures.ts";
import type { SceneProps } from "./scene-props.ts";
import { HEIGHT, type Stage, waveAt } from "./stage.ts";

/** The turns of the rope on the post, one for each tenth of the way. */
const COILS = Array.from({ length: 10 }, (_, at) => at);
/** How far right of the hedgehog the post stands. */
export const POST = 122;
/** How far apart the turns of the rope lie on it. */
export const COIL_GAP = 8.4;

/** The lines on the water: they lie closer to each other in the distance. */
const LINES = [264, 290, 326, 370, 424].map((y, at) => ({
  y,
  high: 3 + at * 1.7,
  long: 90 + at * 34,
  opacity: 0.22 + at * 0.05,
  strokeWidth: 1.5 + at * 0.6,
  strokeDasharray: `${String(40 + at * 16)} ${String(50 + at * 24)}`,
}));
/** How long the wave at the lower edge is. */
export const FRONT_WAVE = 210;
/** After so much each line looks the same again. */
export const LINE_LENGTHS: readonly number[] = LINES.map(({ long }) => long);

const ROUND = { fill: "none", strokeLinecap: "round" } as const;

/** Draws the scene as it is before anything moves. */
export function RopeScene({ stage, book, ...figure }: SceneProps): ReactNode {
  return (
    <>
      <Backdrop stage={stage} />
      <g {...part("lines")}>
        {LINES.map(({ y, high, long, ...line }) => (
          <path
            key={y}
            d={waveAt(stage, y, high, long)}
            className="bringing-line"
            {...ROUND}
            {...line}
          />
        ))}
      </g>
      <Raft book={book} />
      <Dock stage={stage} />
      <Figure {...figure} />
      <path {...part("ropeEdge")} stroke={COLOURS.ropeEdge} strokeWidth="8.5" {...ROUND} />
      <path {...part("rope")} stroke={COLOURS.rope} strokeWidth="6" {...ROUND} />
      <path
        {...part("ropeTurns")}
        stroke={COLOURS.ropeTurn}
        strokeWidth="6"
        strokeDasharray="3 8"
        fill="none"
      />
      <Paws />
      <LiftedBook book={book} />
      <path
        {...part("front")}
        d={`${waveAt(stage, 478, 11, FRONT_WAVE)}V${String(HEIGHT + 20)}H-500Z`}
        className="bringing-front"
      />
    </>
  );
}

function Raft({ book }: Pick<SceneProps, "book">): ReactNode {
  return (
    <g {...part("raft")}>
      <ellipse {...part("wake")} cy="6" rx="74" ry="9" className="bringing-wake" />
      <g {...part("rock")}>
        <g {...part("cargo")} transform="translate(0 -12)">
          <BookProp book={book} />
        </g>
        <use href={thingOf("raft")} />
      </g>
      <path
        d={`M-78 5q13-8 26 0${"t26 0".repeat(5)}`}
        className="bringing-foam"
        strokeWidth="3"
        {...ROUND}
      />
    </g>
  );
}

function Dock({ stage }: { readonly stage: Stage }): ReactNode {
  const place = `translate(${String(stage.dock)} ${String(stage.y)})`;
  const post = stage.x + POST;
  return (
    <>
      <use href={thingOf("posts")} transform={place} />
      <use href={thingOf("dock")} transform={place} />
      <use href={thingOf("bollard")} transform={`translate(${String(post)} ${String(stage.y)})`} />
      <path {...part("tail")} stroke={COLOURS.coilShade} strokeWidth="7" {...ROUND} />
      <g {...part("coils")}>
        {COILS.map((at) => (
          <path
            key={at}
            pathLength="100"
            d={`M${String(post - 21)} ${String(stage.y - 10 - at * COIL_GAP)}a21 7 0 0 0 42 0a21 7 0 0 0-42 0`}
            stroke={at % 2 === 0 ? COLOURS.coil : COLOURS.coilShade}
            strokeWidth="9"
            {...ROUND}
          />
        ))}
      </g>
    </>
  );
}
