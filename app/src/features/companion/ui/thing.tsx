// A thing of the room, whatever it is: a gift, or a reward on its ribbon.
import type { ReactNode } from "react";
import { drawingOfEmblem } from "../../../shell/emblems/index.ts";
import type { Box } from "../room/places.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { isMedal, type MedalCode, type ThingCode } from "../thing-codes.ts";
import { Gift } from "./gift.tsx";

/** Its sheet is as large as that of a gift. */
const SHEET = 48;

interface ThingProps {
  readonly of: ThingCode;
  readonly box: Box;
  /** How bright the lamps are, from 0 to 1. */
  readonly lamps?: number;
}

/** Draws a thing into a drawing, as large as its box. */
export function Thing({ of, box, lamps = 0 }: ThingProps): ReactNode {
  return isMedal(of) ? <Medal of={of} box={box} /> : <Gift of={of} box={box} lamps={lamps} />;
}

/** The emblem of a reward on a golden medal. On a board it stands on its rim. */
function Medal({ of, box }: { readonly of: MedalCode; readonly box: Box }): ReactNode {
  return (
    <svg {...box} viewBox="0 0 48 48">
      <path fill={ROOM_COLOURS.ember} d="M15 2h8l4 15h-8z" />
      <path fill={ROOM_COLOURS.emberShade} d="M33 2h-8l-4 15h8z" />
      <circle cx="24" cy="29" r="17.5" fill={ROOM_COLOURS.goldShade} />
      <circle cx="24" cy="28.5" r="17" fill={ROOM_COLOURS.gold} />
      <circle cx="24" cy="28.5" r="14" fill={ROOM_COLOURS.paper} />
      <use href={drawingOfEmblem(of)} x="14" y="18.5" width="20" height="20" />
    </svg>
  );
}

/** Draws a thing beside words. The name beside it says what it is. */
export function ThingIcon({ of }: { readonly of: ThingCode }): ReactNode {
  return (
    <svg className="gift-icon" viewBox="0 0 48 48" aria-hidden="true">
      <Thing of={of} box={{ x: 0, y: 0, width: SHEET, height: SHEET }} />
    </svg>
  );
}
