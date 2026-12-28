// The lookout has no walls: what hangs there is held by small balloons, and the board by two.
import type { ReactNode } from "react";
import type { Arrangement } from "../../room/arrangement.ts";
import { type CabinPlace, spotOf } from "../../room/gift-places.ts";
import { CABIN_LOOKS, paintedBoard } from "../cabin-looks.ts";
import { BOOK_COLOURS, ROOM_COLOURS } from "../../room/room-colours.ts";

/** What hangs on the left, by the names of the places. */
export const HANGING_LEFT = ["left-1", "left-2"] as const satisfies readonly CabinPlace[];
/** What hangs on the right. */
export const HANGING_RIGHT = ["right-1", "right-2"] as const satisfies readonly CabinPlace[];

/** The two ends of the board, which is always there. */
const BOARD = { ends: [146, 232], y: 118 } as const;

interface BalloonsProps {
  readonly placed: Arrangement["placed"];
  readonly on: readonly CabinPlace[];
}

/** Draws one over each thing that is there, and on the left the board with its two. */
export function Balloons({ placed, on }: BalloonsProps): ReactNode {
  const held = on.filter((name) => placed.has(`lookout:${name}`));
  return (
    <>
      {on === HANGING_LEFT && (
        <>
          {BOARD.ends.map((x, index) => (
            <Balloon key={x} x={x} y={BOARD.y} colour={index} />
          ))}
          <rect
            x="138"
            y={BOARD.y}
            width="102"
            height="6"
            rx="2"
            fill={paintedBoard(CABIN_LOOKS.lookout.board)}
          />
        </>
      )}
      {held.map((name, index) => {
        const { x, y, width } = spotOf(`lookout:${name}`).box;
        return <Balloon key={name} x={x + width / 2} y={y + 6} colour={index + 3} />;
      })}
    </>
  );
}

interface BalloonProps {
  readonly x: number;
  /** Where its cord ends. */
  readonly y: number;
  readonly colour: number;
}

function Balloon({ x, y, colour }: BalloonProps): ReactNode {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <path d="M0 0Q3 -14 0 -30" fill="none" stroke={ROOM_COLOURS.ink} strokeWidth="1" />
      <path
        d="M0 -28C-9 -34 -15 -42 -15 -50A15 15 0 0 1 15 -50C15 -42 9 -34 0 -28L3 -24H-3Z"
        fill={BOOK_COLOURS[colour % BOOK_COLOURS.length]}
      />
      <path
        d="M-8 -52Q-7 -59 -1 -60"
        fill="none"
        stroke={ROOM_COLOURS.light}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity=".7"
      />
    </g>
  );
}
