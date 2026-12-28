// The sea around the ship, from edge to edge of the page: behind it the far waves with an island, before it the water in which it lies.
//
// Whatever moves in it is a box with a drawing of its own: each line of waves, the gulls, what swims. A phone moves a box as a
// finished picture, and a line inside a drawing it would draw anew in every frame, with the whole sea (docs/DECISIONS.md, 2026-12-28).
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../../room/room-colours.ts";
import type { RoomLight } from "../../room/room-light.ts";
import { Shade } from "../../room/ui/drawings/shade.tsx";
import { SHIP } from "../pictures.ts";

/** Wide enough for every page, in the units of the ship, and one wave. */
const HALF = 2400;
const WAVE = 60;
const DEEP = 1400;

/** A line of waves with all the water below it. */
function waves(y: number, high: number): string {
  const count = (2 * HALF) / WAVE;
  return `M${String(-HALF)} ${String(y)}q${String(WAVE / 4)} ${String(-high)} ${String(WAVE / 2)} 0${`t${String(WAVE / 2)} 0`.repeat(2 * count - 1)}V${String(DEEP)}H${String(-HALF)}Z`;
}

const HILLS = waves(0, 9);
const FAR_HILLS = waves(0, 6);

interface SeaProps {
  /** How high it stands at the ship. */
  readonly water: number;
  readonly light: Pick<RoomLight, "sea" | "darkness">;
  readonly isBehind?: boolean;
}

/** Draws one of its two layers. */
export function Sea({ water, light, isBehind = false }: SeaProps): ReactNode {
  return isBehind ? (
    <FarSea water={water} light={light} />
  ) : (
    <NearSea water={water} light={light} />
  );
}

interface MovingProps {
  /** Which movement of ship.css it has. */
  readonly className: string;
  readonly children: ReactNode;
}

/** A box that the browser moves, with its drawing. The box has no size: the drawing is in the units of the ship, as everything here. */
function Moving({ className, children }: MovingProps): ReactNode {
  return (
    <span className={`ship-moving ${className}`}>
      <svg>{children}</svg>
    </span>
  );
}

function FarSea({ water, light: { sea, darkness } }: SeaProps): ReactNode {
  return (
    <div className="ship-sea" aria-hidden="true">
      <svg>
        <Shade darkness={darkness}>
          <use href={`${SHIP}#far-island`} x="250" y={water - 98} width="156" height="88" />
          <use href={`${SHIP}#far-island`} x="-640" y={water - 72} width="106" height="60" />
        </Shade>
      </svg>
      <Moving className="ship-gulls">
        <Shade darkness={darkness}>
          <use href={`${SHIP}#far-gull`} x="-196" y="-330" width="34" height="13" />
          <use href={`${SHIP}#far-gull`} x="-160" y="-352" width="24" height="9" />
          <use href={`${SHIP}#far-gull`} x="330" y="-260" width="34" height="13" />
        </Shade>
      </Moving>
      <Moving className="ship-waves ship-waves--far">
        <path
          transform={`translate(0 ${String(water - 16)})`}
          d={FAR_HILLS}
          fill={sea}
          opacity=".55"
        />
      </Moving>
    </div>
  );
}

function NearSea({ water, light: { sea, darkness } }: SeaProps): ReactNode {
  return (
    <div className="ship-sea" aria-hidden="true">
      <Moving className="ship-waves">
        <path transform={`translate(0 ${String(water)})`} d={HILLS} fill={sea} opacity=".62" />
      </Moving>
      <Moving className="ship-waves ship-waves--far">
        <path transform={`translate(0 ${String(water + 34)})`} d={HILLS} fill={sea} opacity=".5" />
      </Moving>
      <Moving className="ship-waves">
        <path
          transform={`translate(0 ${String(water + 78)})`}
          d={HILLS}
          fill={ROOM_COLOURS.light}
          opacity=".1"
        />
      </Moving>
      <Moving className="ship-swims">
        <Shade darkness={darkness}>
          <use href={`${SHIP}#far-fish`} x="-150" y={water + 96} width="30" height="19" />
          <use href={`${SHIP}#far-fish`} x="-112" y={water + 114} width="20" height="13" />
          <use href={`${SHIP}#far-whale`} x="96" y={water + 74} width="84" height="47" />
          <use href={`${SHIP}#far-whale`} x="-560" y={water + 60} width="140" height="79" />
          <use href={`${SHIP}#far-fish`} x="420" y={water + 90} width="40" height="25" />
        </Shade>
      </Moving>
    </div>
  );
}
