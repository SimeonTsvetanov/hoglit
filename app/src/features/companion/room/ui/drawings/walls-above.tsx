// What the two walls of a cabin go on with above the garland, up to the edge of every page: nobody looks over them into the sky.
import type { ReactNode } from "react";

/** How each wall stands in the corner, the same as in ../room.css. */
export const ON_LEFT = "matrix(.866 -.5 0 1 -109.83 240)";
/** The other wall. */
export const ON_RIGHT = "matrix(.866 .5 0 1 195 64)";
/** From where to where the walls go: beyond the edges of the widest page. */
export const LEFT_ENDS = [-1800, 352] as const;
/** The same for the other wall. */
export const RIGHT_ENDS = [0, 2150] as const;

const PLANK = 24;
/** So many planks lie above each other: in the corners of the widest page the walls begin far below its upper edge. */
const PLANKS = 100;
const TOP = -PLANK * PLANKS;
/** The beam under the ceiling, on which the garland hangs. */
const BEAM = { height: 14, light: 3 };

/** The colours of the planks, every second one a little darker, and of the line between them. */
export interface PlankColours {
  readonly wall: string;
  readonly wall2: string;
  readonly line: string;
}

interface WallsAboveProps {
  readonly left: PlankColours;
  readonly right: PlankColours;
  /** The beam: the wood, and the light on its edge. */
  readonly beam: string;
  readonly beamLight: string;
}

/** Draws them, in the units of the picture. */
export function WallsAbove({ left, right, beam, beamLight }: WallsAboveProps): ReactNode {
  const wood = { beam, beamLight };
  return (
    <>
      <g transform={ON_LEFT}>
        <Above colours={left} ends={LEFT_ENDS} {...wood} />
      </g>
      <g transform={ON_RIGHT}>
        <Above colours={right} ends={RIGHT_ENDS} {...wood} />
      </g>
    </>
  );
}

interface AboveProps extends Pick<WallsAboveProps, "beam" | "beamLight"> {
  readonly colours: PlankColours;
  readonly ends: readonly [from: number, to: number];
}

function Above({ colours, ends: [from, to], beam, beamLight }: AboveProps): ReactNode {
  const wide = { x: from, width: to - from };
  const across = (y: number): string => `M${String(from)} ${String(y)}H${String(to)}`;
  const rows = Array.from({ length: PLANKS }, (_, index) => TOP + index * PLANK);
  const seconds = rows
    .filter((_, index) => index % 2 === 0)
    .map((y) => `${across(y)}v${String(PLANK)}H${String(from)}Z`)
    .join("");
  return (
    <>
      <rect {...wide} y={TOP} height={-TOP} fill={colours.wall} />
      <path d={seconds} fill={colours.wall2} />
      <path d={rows.map(across).join("")} stroke={colours.line} strokeWidth="1.4" />
      <rect {...wide} y={-BEAM.height} height={BEAM.height} fill={beam} />
      <rect {...wide} y={-BEAM.height} height={BEAM.light} fill={beamLight} opacity=".45" />
    </>
  );
}
