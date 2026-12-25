// The jar with the finds from the sea: the newest lie on top. It shows how many there are only roughly; its words say the number.
import type { FindCode } from "@app/core/companion";
import type { ReactNode } from "react";
import { Find } from "./find-icon.tsx";
import { ROOM_COLOURS } from "../room/room-colours.ts";

/** Where a find lies in the jar, from the bottom up: its middle, and how it is turned. */
const PLACES = [
  [-11, -13, -20],
  [11, -13, 15],
  [0, -14, 0],
  [-10, -26, 25],
  [10, -27, -15],
  [0, -33, 10],
  [-9, -40, -10],
  [9, -41, 20],
] as const;
const SIZE = 19;
/** The middle of its foot, in the picture of the room. */
const FOOT = "translate(292 704)";
/** From the neck down, a little wider than high. */
const GLASS = "M-15 -55h30v5q9 4 9 13v27q0 10-10 10h-28q-10 0-10-10v-27q0-9 9-13z";

/** Draws the jar with as many of these finds as have a place in it. */
export function Jar({ newest }: { readonly newest: readonly FindCode[] }): ReactNode {
  // The first place is at the bottom, so the newest of those that fit gets the last one.
  const lying = newest.slice(0, PLACES.length).toReversed();
  return (
    <g transform={FOOT}>
      <ellipse cx="2" cy="-3" rx="30" ry="10" fill={ROOM_COLOURS.jarShade} opacity=".22" />
      <path d={GLASS} fill={ROOM_COLOURS.glass} opacity=".6" />
      {PLACES.slice(0, lying.length).map(([x, y, turned], index) => (
        <JarFind
          key={lying[index]}
          of={lying[index]}
          at={`translate(${String(x)} ${String(y)}) rotate(${String(turned)})`}
        />
      ))}
      <path d={GLASS} fill={ROOM_COLOURS.glass} opacity=".14" />
      <path
        d="M-18 -38q0-6 6-8M-18 -31v14"
        fill="none"
        stroke={ROOM_COLOURS.light}
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".85"
      />
      <path d="M-17 -63h34v9h-34z" fill={ROOM_COLOURS.cork} />
      <path d="M-17 -63h34v3h-34z" fill={ROOM_COLOURS.light} opacity=".35" />
    </g>
  );
}

interface JarFindProps {
  readonly of: FindCode | undefined;
  readonly at: string;
}

function JarFind({ of, at }: JarFindProps): ReactNode {
  if (of === undefined) return null;
  return (
    <g transform={at}>
      <Find of={of} box={{ x: -SIZE / 2, y: -SIZE / 2, width: SIZE, height: SIZE }} />
    </g>
  );
}
