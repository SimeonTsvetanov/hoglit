// What moves on the clock and on the ruler, the hearts, and the light on the floor.
import type { ReactNode } from "react";
import { handsAt } from "../../clock-hands.ts";
import { ROOM_COLOURS } from "../../room-colours.ts";

/** The two hands of the clock, with the time of the phone. */
export function Hands(time: { readonly hours: number; readonly minutes: number }): ReactNode {
  const { hour, minute } = handsAt(time);
  const { ink, ember, gold } = ROOM_COLOURS;
  return (
    <g transform="translate(46 101)" strokeLinecap="round">
      <path transform={`rotate(${String(hour)})`} d="M0 3V-13" stroke={ink} strokeWidth="4" />
      <path transform={`rotate(${String(minute)})`} d="M0 4V-20" stroke={ember} strokeWidth="2.8" />
      <circle r="3.4" fill={ink} />
      <circle r="1.2" fill={gold} />
    </g>
  );
}

/** The arrow on the ruler, at the level of the hedgehog: 1 is at the bottom and 100 at the top. */
export function LevelArrow({ level }: { readonly level: number }): ReactNode {
  const y = 226 - Math.min(100, level) * 1.6;
  return (
    <>
      <rect x="199" y={y} width="4.5" height={230 - y} rx="2" fill={ROOM_COLOURS.gold} />
      <path
        d={`M198 ${String(y)}l-10 -6.5v13ZM198 ${String(y - 1.8)}h18v3.6h-18Z`}
        fill={ROOM_COLOURS.ember}
      />
    </>
  );
}

const HEARTS = [
  [22, 34],
  [48, 20],
  [74, 34],
] as const;

/** Three small hearts over the hedgehog. */
export function Hearts(): ReactNode {
  return HEARTS.map(([x, y]) => (
    <path
      key={x}
      transform={`translate(${String(x)} ${String(y)}) scale(1.25)`}
      d="M0 8C-12 0 -9 -9 -3 -8Q0 -7 0 -4Q0 -7 3 -8C9 -9 12 0 0 8Z"
      fill={ROOM_COLOURS.ember}
      stroke={ROOM_COLOURS.paper}
      strokeWidth="1.6"
      paintOrder="stroke"
    />
  ));
}

/**
 * The glass of the porthole as it falls on the floor. Of the wall to the floor: as wide as the window, and longer, because the light comes
 * from aside. A higher point of the glass falls further into the room.
 */
const FALLEN = "translate(182 133) matrix(1.1 0 .55 1.55 0 0)";
const GLASS = 43;

/** The light on the floor before the window. */
export function Sunbeam({
  colour,
  darkness,
}: {
  readonly colour: string;
  readonly darkness: number;
}): ReactNode {
  return (
    <g transform="matrix(.866 .5 -.866 .5 195 400)">
      <circle transform={FALLEN} r={GLASS} fill={colour} opacity={0.5 - darkness * 0.36} />
    </g>
  );
}
