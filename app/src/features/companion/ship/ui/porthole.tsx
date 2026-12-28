// The round window of a later cabin, with the sky and the sea as they are now.
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import { Ball, RoundWindow } from "../../room/ui/drawings/round-window.tsx";
import type { RoomTime } from "../../room/ui/use-room-light.ts";

const MIDDLE = { x: 112, y: 135 };
const GLASS = 37;
const RIM = 46;
const STARS = [
  [92, 118, 1.4],
  [104, 108, 1.1],
  [122, 112, 1.5],
  [134, 124, 1.1],
  [112, 126, 1],
] as const;
/** The edge of the sea is one straight line, as the boards beside it; only near the ship it has small waves. */
const WAVES = "M70 159q3.5-3 7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0t7 0V186H70Z";
const CRESTS = "M82 152h8M99 150h5M108 154h10M127 151h7M92 165h9M113 167h6";
/** The larger window of the first cabin, for which the place of the sun is counted, lies so far away. */
const NEARER = 0.62;

interface PortholeProps {
  readonly time: RoomTime;
  /** Its frame, and what hangs around it: a part of the drawing of the cabin. */
  readonly children: ReactNode;
}

/** Draws the glass with the frame over it. */
export function Porthole({ time: { light }, children }: PortholeProps): ReactNode {
  const { pane, sea, inSky, darkness, at } = light;
  const { light: white } = ROOM_COLOURS;
  const sunX = MIDDLE.x + (at.x - 149) * NEARER;
  const sunY = MIDDLE.y + (at.y - 140) * NEARER;
  return (
    <RoundWindow middle={MIDDLE} glass={GLASS} rim={RIM} darkness={darkness} frame={children}>
      <g transform={`translate(${String(-MIDDLE.x)} ${String(-MIDDLE.y)})`}>
        <path d="M70 84H154V186H70Z" fill={pane} />
        <g fill={white} opacity={darkness}>
          {STARS.map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>
        <Ball x={sunX} y={sunY}>
          <circle r="13" fill={inSky} opacity=".28" />
          <circle r="8" fill={inSky} />
        </Ball>
        <path
          d="M105 115a4 4 0 0 1 5-4a7 7 0 0 1 13 0a4 4 0 0 1 4 4Z"
          fill={white}
          opacity={(1 - darkness) * 0.85}
        />
        <path d="M70 146H154V186H70Z" fill={sea} />
        <path d={WAVES} fill={white} opacity=".16" />
        <path
          d={CRESTS}
          fill="none"
          stroke={white}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity=".55"
        />
      </g>
    </RoundWindow>
  );
}
