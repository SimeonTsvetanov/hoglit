// The sea around the ship, from edge to edge of the page: behind it the far waves with an island, before it the water in which it lies.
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

function FarSea({ water, light: { sea, darkness } }: SeaProps): ReactNode {
  return (
    <svg className="ship-sea" aria-hidden="true">
      <Shade darkness={darkness}>
        <use href={`${SHIP}#far-island`} x="250" y={water - 98} width="156" height="88" />
        <use href={`${SHIP}#far-island`} x="-640" y={water - 72} width="106" height="60" />
        <g className="ship-gulls">
          <use href={`${SHIP}#far-gull`} x="-196" y="-330" width="34" height="13" />
          <use href={`${SHIP}#far-gull`} x="-160" y="-352" width="24" height="9" />
          <use href={`${SHIP}#far-gull`} x="330" y="-260" width="34" height="13" />
        </g>
      </Shade>
      <g transform={`translate(0 ${String(water - 16)})`}>
        <path className="ship-waves ship-waves--far" d={FAR_HILLS} fill={sea} opacity=".55" />
      </g>
    </svg>
  );
}

function NearSea({ water, light: { sea, darkness } }: SeaProps): ReactNode {
  return (
    <svg className="ship-sea" aria-hidden="true">
      <g transform={`translate(0 ${String(water)})`}>
        <path className="ship-waves" d={HILLS} fill={sea} opacity=".62" />
        <g transform="translate(0 34)">
          <path className="ship-waves ship-waves--far" d={HILLS} fill={sea} opacity=".5" />
        </g>
        <g transform="translate(0 78)">
          <path className="ship-waves" d={HILLS} fill={ROOM_COLOURS.light} opacity=".1" />
        </g>
      </g>
      <Shade darkness={darkness}>
        <g className="ship-swims">
          <use href={`${SHIP}#far-fish`} x="-150" y={water + 96} width="30" height="19" />
          <use href={`${SHIP}#far-fish`} x="-112" y={water + 114} width="20" height="13" />
          <use href={`${SHIP}#far-whale`} x="96" y={water + 74} width="84" height="47" />
          <use href={`${SHIP}#far-whale`} x="-560" y={water + 60} width="140" height="79" />
          <use href={`${SHIP}#far-fish`} x="420" y={water + 90} width="40" height="25" />
        </g>
      </Shade>
    </svg>
  );
}
