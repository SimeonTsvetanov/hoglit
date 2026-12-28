// The floor and the two walls of a later cabin, from edge to edge of the page, with what hangs on them.
import type { ReactNode } from "react";
import type { Arrangement } from "../../room/arrangement.ts";
import type { FurnishedCabin, GiftPlace } from "../../room/gift-places.ts";
import { GiftsInPlace } from "../../room/ui/gifts-in-place.tsx";
import { Shade } from "../../room/ui/drawings/shade.tsx";
import {
  LEFT_ENDS,
  ON_LEFT,
  ON_RIGHT,
  RIGHT_ENDS,
  WallsAbove,
} from "../../room/ui/drawings/walls-above.tsx";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import type { RoomTime } from "../../room/ui/use-room-light.ts";
import { CABIN_LOOKS, type CabinLook, paintedBoard } from "../cabin-looks.ts";
import { CABIN_PICTURES } from "../pictures.ts";
import { Balloons, HANGING_LEFT, HANGING_RIGHT } from "./balloons.tsx";
import { Part } from "./part.tsx";
import { Porthole } from "./porthole.tsx";

const HEIGHT = 336;
const PLANK = 24;
/** Where the panel below begins, and how far its grooves are from each other. */
const PANEL_FROM = 266;
const GROOVE = 26;

interface CabinWallsProps {
  readonly cabin: FurnishedCabin;
  /** From 0, bare, to 2. */
  readonly cosiness: number;
  readonly months: readonly number[];
  readonly time: RoomTime;
  readonly placed: Arrangement["placed"];
}

/** Draws them. */
export function CabinWalls({ cabin, cosiness, months, time, placed }: CabinWallsProps): ReactNode {
  const look = CABIN_LOOKS[cabin];
  const { light } = time;
  const put = { placed, light };
  const at = (name: string): GiftPlace => `${cabin}:${name}` as GiftPlace;
  return (
    <>
      <Shade darkness={light.darkness}>
        {cabin !== "lookout" && (
          <WallsAbove left={look} right={look} beam={look.trim} beamLight={ROOM_COLOURS.light} />
        )}
        <Floor look={look} />
        <g transform={ON_LEFT}>
          <Planks look={look} ends={LEFT_ENDS} />
          <Part of={cabin} name="left" />
          {cosiness > 0 && <Part of={cabin} name="cosy-left" />}
          {cabin === "lookout" ? (
            <Balloons placed={placed} on={HANGING_LEFT} />
          ) : (
            <Board look={look} />
          )}
          {cabin === "garden" && <Plants months={months} />}
        </g>
      </Shade>
      <g transform={ON_LEFT}>
        <GiftsInPlace
          {...put}
          places={["shelf-1", "shelf-2", "shelf-3", "left-1", "left-2"].map(at)}
        />
      </g>
      <g transform={ON_RIGHT}>
        <Shade darkness={light.darkness}>
          <Planks look={look} ends={RIGHT_ENDS} />
        </Shade>
        {cabin === "lookout" ? (
          <Balloons placed={placed} on={HANGING_RIGHT} />
        ) : (
          <Porthole time={time}>
            <Part of={cabin} name="frame" />
          </Porthole>
        )}
        <Shade darkness={light.darkness}>
          <Part of={cabin} name="right" />
          {cosiness > 0 && <Part of={cabin} name="cosy-right" />}
        </Shade>
        <GiftsInPlace {...put} places={["right-1", "right-2"].map(at)} />
      </g>
    </>
  );
}

function Board({ look }: { readonly look: CabinLook }): ReactNode {
  return (
    <>
      <path d="M142 124H238V129H142Z" fill={look.low2} opacity=".35" />
      <rect x="138" y="118" width="102" height="6" rx="2" fill={paintedBoard(look.board)} />
    </>
  );
}

function Floor({ look }: { readonly look: CabinLook }): ReactNode {
  const boards = Array.from({ length: 60 }, (_, index) => `M0 ${String(index * 32)}H2300`).join("");
  return (
    <>
      <path d="M-1605 1439.2L195 400L1995 1439.2V2600H-1605Z" fill={look.floor} />
      <path
        d={boards}
        transform="matrix(.866 .5 -.866 .5 195 400)"
        fill="none"
        stroke={look.low2}
        strokeWidth="1.6"
        opacity=".28"
      />
    </>
  );
}

interface PlanksProps {
  readonly look: CabinLook;
  readonly ends: readonly [from: number, to: number];
}

/** The planks of the wall, and the panel below them. */
function Planks({ look, ends: [from, to] }: PlanksProps): ReactNode {
  const across = (y: number): string => `M${String(from)} ${String(y)}H${String(to)}`;
  const every = (length: number, step: number): readonly number[] =>
    Array.from({ length }, (_, index) => index * step);
  const seconds = every(6, 2 * PLANK)
    .map((y) => `${across(y)}v${String(PLANK)}H${String(from)}Z`)
    .join("");
  const lines = every(11, PLANK).map(across).join("");
  const grooves = every(Math.ceil((to - from) / GROOVE), GROOVE)
    .map((x) => `M${String(from + x)} 276V322`)
    .join("");
  const wide = { x: from, width: to - from };
  return (
    <>
      <rect {...wide} height={HEIGHT} fill={look.wall} />
      <path d={seconds} fill={look.wall2} />
      <path d={lines} stroke={look.line} strokeWidth="1.4" />
      <rect {...wide} y={PANEL_FROM} height={HEIGHT - PANEL_FROM} fill={look.low} />
      <path d={grooves} stroke={look.low2} strokeWidth="2" />
      <rect {...wide} y="264" height="8" fill={look.trim} />
      <rect {...wide} y="324" height="12" fill={look.trim} />
    </>
  );
}

const UPPER = { x: 142, y: 147, width: 30, height: 30 };
const LOWER = { x: 140, y: 206, width: 34, height: 34 };

/** A plant for each month with a book, on two boards of six. */
function Plants({ months }: { readonly months: readonly number[] }): ReactNode {
  return months.map((month) => {
    const at = month - 1;
    return (
      <use
        key={month}
        href={`${CABIN_PICTURES.garden}#plant-${String(month)}`}
        {...(at < 6 ? UPPER : LOWER)}
        x={(at < 6 ? UPPER : LOWER).x + (at % 6) * (at < 6 ? 26 : 33)}
      />
    );
  });
}
