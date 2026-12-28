// What is seen through the window: the sky as it is now, the sun or the moon in its real shape, and the sea.
import type { ReactNode } from "react";
import type { Season } from "../../../../../shell/daylight/index.ts";
import { SEASON_PICTURES } from "../../pictures.ts";
import { ROOM_COLOURS } from "../../room-colours.ts";
import type { RoomLight } from "../../room-light.ts";
import { Picture } from "./picture.tsx";
import { Shade } from "./shade.tsx";

/** The middle of the porthole on its wall, and how far its glass goes. */
const MIDDLE = { x: 136, y: 150 };
const GLASS = 41;
/** What is outside is drawn for a larger window, around this point. */
const VIEW = `translate(${String(MIDDLE.x)} ${String(MIDDLE.y)}) scale(.74) translate(-134 -140)`;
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
const CLOUDS =
  "M96 132a5 5 0 0 1 6-5a8 8 0 0 1 15 0a5 5 0 0 1 5 5ZM148 116a4 4 0 0 1 5-4a7 7 0 0 1 12 0a4 4 0 0 1 5 4Z";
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
      <g className="room-porthole">
        <defs>
          <clipPath id="room-pane">
            <circle cx={MIDDLE.x} cy={MIDDLE.y} r={GLASS} />
          </clipPath>
        </defs>
        <g clipPath="url(#room-pane)">
          <g transform={VIEW}>
            <path d="M70 76H198V210H70Z" fill={pane} />
            <g fill={white} opacity={darkness}>
              {STARS.map(([x, y, r]) => (
                <circle key={x} cx={x} cy={y} r={r} />
              ))}
            </g>
            <g transform={`translate(${(at.x - ASIDE).toFixed(1)} ${at.y.toFixed(1)})`}>
              <circle r="20" fill={inSky} opacity=".28" />
              {isSunUp ? <circle r="12" fill={inSky} /> : <Moon phase={moonPhase} colour={inSky} />}
            </g>
            <path d={CLOUDS} fill={white} opacity={(1 - darkness) * 0.85} />
            <path d="M65 171H75Q87 164 99 171T123 171T147 171T171 171T203 171V210H65Z" fill={sea} />
            <path
              d="M65 183H75Q87 177 99 183T123 183T147 183T171 183T203 183V210H65Z"
              fill={white}
              opacity=".14"
            />
            <Shade darkness={darkness}>
              <use href={`${SEASON_PICTURES}#${season}`} x="80" y="76" width="110" height="134" />
            </Shade>
          </g>
        </g>
        <Shade darkness={darkness * 0.6}>
          <Picture of="porthole" />
        </Shade>
      </g>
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
