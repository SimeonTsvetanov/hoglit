// What is seen through the window: the sky as it is now, the sun or the moon in its real shape, and the sea.
import type { ReactNode } from "react";
import type { Season } from "../../../../../shell/daylight/index.ts";
import { SEASON_PICTURES } from "../../pictures.ts";
import { ROOM_COLOURS } from "../../room-colours.ts";
import type { RoomLight } from "../../room-light.ts";
import { Picture } from "./picture.tsx";
import { Ball, RoundWindow } from "./round-window.tsx";
import { Shade } from "./shade.tsx";

/** The middle of the porthole on its wall, and how far its glass goes. */
const MIDDLE = { x: 136, y: 150 };
const GLASS = 41;
const RIM = 52;
/** What is outside is drawn for a larger window, around this point. */
const VIEW = "scale(.78) translate(-134 -142)";
const STARS = [
  [99, 120, 1.6],
  [115, 100, 1.3],
  [145, 112, 1.7],
  [167, 126, 1.3],
  [127, 136, 1.2],
  [157, 98, 1.3],
  [107, 150, 1.3],
  [172, 146, 1.5],
  [139, 92, 1],
] as const;
const CLOUD = "M140 116a5 5 0 0 1 6-5a8 8 0 0 1 15 0a5 5 0 0 1 5 5Z";
/** The edge of the sea is one straight line, as the boards beside it; only near the ship it has small waves. */
const WAVES =
  "M65 181q5-4 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0V216H65Z";
const CRESTS = "M92 172h11M114 169h7M126 174h14M152 170h9M104 189h12M136 191h8";
/** The window hangs so far to the left of the place that `room-light.ts` counts with. */
const ASIDE = 15;

interface OutsideProps {
  readonly light: RoomLight;
  /** The age of the moon, from 0 to 1. */
  readonly moonPhase: number;
  readonly season: Season;
}

/** Draws the panes with all that is behind them. The evening of the room does not reach it. */
export function Outside({ light, moonPhase, season }: OutsideProps): ReactNode {
  const { pane, sea, inSky, isSunUp, darkness, at } = light;
  const { light: white } = ROOM_COLOURS;
  return (
    <>
      <RoundWindow
        middle={MIDDLE}
        glass={GLASS}
        rim={RIM}
        darkness={darkness}
        frame={<Picture of="porthole" />}
      >
        <g transform={VIEW}>
          <path d="M70 70H198V216H70Z" fill={pane} />
          <g fill={white} opacity={darkness}>
            {STARS.map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y} r={r} />
            ))}
          </g>
          <Ball x={at.x - ASIDE} y={at.y}>
            <circle r="20" fill={inSky} opacity=".28" />
            {isSunUp ? <circle r="12" fill={inSky} /> : <Moon phase={moonPhase} colour={inSky} />}
          </Ball>
          <path d={CLOUD} fill={white} opacity={(1 - darkness) * 0.85} />
          <path d="M65 164H203V216H65Z" fill={sea} />
          <path d={WAVES} fill={white} opacity=".16" />
          <path
            d={CRESTS}
            fill="none"
            stroke={white}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity=".55"
          />
          <Shade darkness={darkness}>
            <use href={`${SEASON_PICTURES}#${season}`} x="80" y="76" width="110" height="134" />
          </Shade>
        </g>
      </RoundWindow>
      <Shade darkness={darkness}>
        <Picture of="window" />
      </Shade>
    </>
  );
}

const RADIUS = 12;

/** Draws the lit part of the moon as it is seen north of the equator: a young moon is lit on its right side. */
function Moon({ phase, colour }: { readonly phase: number; readonly colour: string }): ReactNode {
  const isGrowing = phase < 0.5;
  // The line between light and dark is half an ellipse, as wide as the cosine of the age says.
  const width = Math.cos(phase * 2 * Math.PI) * RADIUS;
  const outer = isGrowing ? 1 : 0;
  const inner = width > 0 === isGrowing ? 0 : 1;
  const r = String(RADIUS);
  return (
    <>
      <circle r={r} fill={colour} opacity=".16" />
      <path
        d={`M0 -${r}A${r} ${r} 0 0 ${String(outer)} 0 ${r}A${Math.abs(width).toFixed(1)} ${r} 0 0 ${String(inner)} 0 -${r}Z`}
        fill={colour}
      />
    </>
  );
}
