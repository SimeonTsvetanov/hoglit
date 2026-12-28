// What is seen around the ship, behind its deck and over the lookout: the sky with its clouds or stars.
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../room-colours.ts";
import type { RoomLight } from "../room-light.ts";

/** From the left and from above in per cent, and how large. */
const STARS = [
  [5, 7, 1.5],
  [13, 14, 1],
  [21, 5, 1.2],
  [29, 11, 1],
  [38, 4, 1.5],
  [47, 9, 1],
  [56, 5, 1.2],
  [64, 13, 1],
  [73, 6, 1.5],
  [82, 11, 1],
  [91, 5, 1.2],
  [96, 16, 1],
  [3, 22, 1.2],
  [16, 26, 1],
  [87, 24, 1.5],
  [94, 33, 1],
  [8, 37, 1],
] as const;
/** From the left and from above in per cent, and how wide. */
const CLOUDS = [
  [4, 5, 96],
  [70, 9, 72],
  [40, 1.5, 53],
] as const;
const CLOUD = "M4 34Q4 22 17 22Q21 8 36 12Q46 0 60 9Q76 6 78 20Q92 20 92 34Z";

/** Names a gradient of the drawing as what fills a shape. */
const paintOf = (id: string): string => `url(#${id})`;
const inPercent = (value: number): string => `${String(value)}%`;

/** Draws everything behind the room. */
export function Sky({
  light: { sky, darkness },
}: {
  readonly light: Pick<RoomLight, "sky" | "darkness">;
}): ReactNode {
  return (
    <svg className="room-sky" aria-hidden="true">
      <defs>
        <linearGradient id="room-sky" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".62" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill={paintOf("room-sky")} />
      <g fill={ROOM_COLOURS.light} opacity={darkness}>
        {STARS.map(([left, top, r]) => (
          <circle key={left} cx={inPercent(left)} cy={inPercent(top)} r={r} />
        ))}
      </g>
      <g fill={ROOM_COLOURS.light} opacity={0.85 - darkness * 0.7}>
        {CLOUDS.map(([left, top, width]) => (
          <svg
            key={left}
            x={inPercent(left)}
            y={inPercent(top)}
            width={width}
            height={width / 2}
            viewBox="0 0 96 36"
            overflow="visible"
          >
            <path className="room-drift" d={CLOUD} />
          </svg>
        ))}
      </g>
    </svg>
  );
}
