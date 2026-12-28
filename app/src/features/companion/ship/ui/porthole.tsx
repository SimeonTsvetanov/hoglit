// The round window of a later cabin, with the sky and the sea as they are now.
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import { Shade } from "../../room/ui/drawings/shade.tsx";
import type { RoomTime } from "../../room/ui/use-room-light.ts";

const MIDDLE = { x: 112, y: 135 };
const GLASS = 37;
const FRAME = 44;
const STARS = [
  [92, 118, 1.4],
  [104, 108, 1.1],
  [122, 112, 1.5],
  [134, 124, 1.1],
  [112, 126, 1],
] as const;
/** The larger window of the first cabin, for which the place of the sun is counted, lies so far away. */
const NEARER = 0.62;

/** Takes back how the wall stands, around the middle of the window: a porthole is round, also on a wall that is seen from the side. */
const ROUND = "translate(112 135) matrix(1.1547 -.5774 0 1 0 0) translate(-112 -135)";

interface PortholeProps {
  readonly time: RoomTime;
  /** Its frame, and what hangs around it: a part of the drawing of the cabin. */
  readonly children: ReactNode;
}

/** Draws the glass with the frame over it. */
export function Porthole({ time: { light }, children }: PortholeProps): ReactNode {
  const { pane, sea, inSky, darkness, at } = light;
  const { light: white, goldShade } = ROOM_COLOURS;
  const sunX = MIDDLE.x + (at.x - 149) * NEARER;
  const sunY = MIDDLE.y + (at.y - 140) * NEARER;
  return (
    <g transform={ROUND}>
      <circle cx={MIDDLE.x} cy={MIDDLE.y} r={FRAME} fill={goldShade} />
      <clipPath id="ship-glass">
        <circle cx={MIDDLE.x} cy={MIDDLE.y} r={GLASS} />
      </clipPath>
      <g clipPath="url(#ship-glass)">
        <path d="M70 90H154V180H70Z" fill={pane} />
        <g fill={white} opacity={darkness}>
          {STARS.map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>
        <circle cx={sunX} cy={sunY} r="13" fill={inSky} opacity=".28" />
        <circle cx={sunX} cy={sunY} r="8" fill={inSky} />
        <path
          d="M84 124a4 4 0 0 1 5-4a7 7 0 0 1 13 0a4 4 0 0 1 4 4Z"
          fill={white}
          opacity={(1 - darkness) * 0.85}
        />
        <path d="M70 146q7-4 14 0t14 0t14 0t14 0t14 0t14 0V180H70Z" fill={sea} />
        <path d="M70 156q7-4 14 0t14 0t14 0t14 0t14 0t14 0V180H70Z" fill={white} opacity=".16" />
        <path
          d="M84 122Q90 106 106 102"
          fill="none"
          stroke={white}
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".6"
        />
      </g>
      <Shade darkness={darkness}>{children}</Shade>
    </g>
  );
}
