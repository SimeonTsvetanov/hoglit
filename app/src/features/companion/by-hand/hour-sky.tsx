// The sky over the sea at the chosen moment: the same sun that lights the cabin, on the way that it really goes on that day.
import type { ReactNode } from "react";
import { daylightAt, momentOf } from "../../../shell/daylight/index.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { lightOf } from "../room/room-light.ts";

/** The sheet of the drawing. */
const SHEET = { width: 320, height: 200 } as const;
const HORIZON = 154;
/** So far from the edges the sun stays: as far as the handle of the line below it. */
const EDGE = 11;
const paintOf = (id: string): string => `url(#${id})`;
/** Nearer to the edge than this the sun would be cut off, though the handle goes on for a little. */
const WHOLE = 20;
/** How high the sun and the moon get in the drawing, and at how many degrees they are there. */
const TOP = { height: 122, degrees: 50 } as const;
/** From the left, from above, and how large. */
const STARS = [
  [22, 24, 1.4],
  [54, 58, 1],
  [83, 17, 1],
  [112, 42, 1.4],
  [146, 20, 1],
  [181, 52, 1.2],
  [205, 15, 1.4],
  [238, 38, 1],
  [268, 19, 1.2],
  [298, 55, 1.4],
] as const;

interface HourSkyProps {
  /** YYYY-MM-DD. */
  readonly day: string;
  /** Since midnight. */
  readonly minute: number;
  /** How far the line below is moved, from 0 to 1: the sun stands above its handle. */
  readonly share: number;
}

/** Draws it. A screen reader hears the hours themselves. */
export function HourSky({ day, minute, share }: HourSkyProps): ReactNode {
  const daylight = daylightAt(momentOf(day, minute));
  const { sky, sea, inSky, isSunUp, darkness, lamps } = lightOf(daylight);
  const climbed = Math.min(1, Math.abs(daylight.sun.height) / TOP.degrees);
  const aboveHandle = EDGE + share * (SHEET.width - 2 * EDGE);
  const x = Math.min(SHEET.width - WHOLE, Math.max(WHOLE, aboveHandle));
  const y = HORIZON + 8 - TOP.height * Math.sqrt(climbed);
  return (
    <svg
      className="hour-sky"
      viewBox={`0 0 ${String(SHEET.width)} ${String(SHEET.height)}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hour-sky" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width={SHEET.width} height={HORIZON} fill={paintOf("hour-sky")} />
      <g fill={ROOM_COLOURS.light} opacity={darkness}>
        {STARS.map(([left, top, r]) => (
          <circle key={left} cx={left} cy={top} r={r} />
        ))}
      </g>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} fill={inSky}>
        <circle r="21" opacity=".25" />
        {isSunUp ? <circle r="13" /> : <path d="M4-13A13 13 0 1 0 13 5 11 11 0 0 1 4-13Z" />}
      </g>
      <rect y={HORIZON} width={SHEET.width} height={SHEET.height - HORIZON} fill={sea} />
      <Boat lamps={lamps} />
      <path
        d="M0 172q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0V200H0Z"
        fill={sea}
      />
      <path
        d="M0 172q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0"
        fill="none"
        stroke={ROOM_COLOURS.light}
        strokeWidth="2"
        opacity=".45"
      />
    </svg>
  );
}

/** The boat of the hedgehog, far out. In the dark its lamp is on. */
function Boat({ lamps }: { readonly lamps: number }): ReactNode {
  return (
    <g transform="translate(160 177) scale(1.25)">
      <path d="M0-44V-8" stroke={ROOM_COLOURS.rimEdge} strokeWidth="3" />
      <path d="M3-43Q26-30 24-13H3Z" fill={ROOM_COLOURS.paper} />
      <path d="M-3-38Q-18-26-17-13H-3Z" fill={ROOM_COLOURS.ember} />
      <path d="M-30-9H30Q26 6 14 6H-14Q-26 6-30-9Z" fill={ROOM_COLOURS.rimDeep} />
      <path d="M-30-9H30L29-5H-29Z" fill={ROOM_COLOURS.rimSide} />
      <g fill={ROOM_COLOURS.gold} opacity={lamps}>
        <circle cx="-23" cy="-15" r="11" opacity=".3" />
        <circle cx="-23" cy="-15" r="4" />
      </g>
    </g>
  );
}
