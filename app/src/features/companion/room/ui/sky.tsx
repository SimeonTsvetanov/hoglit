// What is seen around the ship, behind its deck and over the lookout: the sky with its clouds or stars.
//
// Each cloud is a box with its drawing, and the box drifts: a phone moves a box as a finished picture, and a shape inside the
// drawing of the sky it would draw anew in every frame, with the whole sky (docs/DECISIONS.md, 2026-12-28).
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../room-colours.ts";
import type { RoomLight } from "../room-light.ts";
import { placeBy } from "./place-by.ts";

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
/** The sheet of a cloud. Its box is twice as wide as high, and the cloud lies in the middle of it. */
const CLOUD_SHEET = { width: 96, height: 36 } as const;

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
    <div className="room-sky" aria-hidden="true">
      <svg>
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
      </svg>
      {CLOUDS.map(([left, top, width]) => (
        <Cloud key={left} left={left} top={top} width={width} seen={0.85 - darkness * 0.7} />
      ))}
    </div>
  );
}

interface CloudProps {
  /** From the left and from above in per cent of the sky. */
  readonly left: number;
  readonly top: number;
  /** How wide it is seen, in pixels. */
  readonly width: number;
  /** How much of it can be seen, from 0 to 1. */
  readonly seen: number;
}

/**
 * Draws a cloud. The outer box stands in the sky and makes the cloud as small as it is seen; the inner one drifts, by the
 * lengths of the drawing (`water-sway`), so a small cloud goes a shorter way.
 */
function Cloud({ left, top, width, seen }: CloudProps): ReactNode {
  return (
    <span
      ref={placeBy({
        "--room-left": inPercent(left),
        "--room-top": inPercent(top),
        "--room-cloud": width / CLOUD_SHEET.width,
      })}
      className="room-cloud"
    >
      <span className="room-drift">
        <svg viewBox={`0 0 ${String(CLOUD_SHEET.width)} ${String(CLOUD_SHEET.height)}`}>
          <path d={CLOUD} fill={ROOM_COLOURS.light} opacity={seen} />
        </svg>
      </span>
    </span>
  );
}
