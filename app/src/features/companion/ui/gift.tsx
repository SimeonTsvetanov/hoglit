// A thing that a level has given: in the room, on the tray and on the trail. All of them are parts of one file.
import type { Age, GiftCode, Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import { drawingOfGift } from "../room/pictures.ts";
import type { Box } from "../room/places.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { HedgehogFigure } from "./hedgehog.tsx";
import "./gift.css";

/** Who looks out of a portrait: the hedgehog as it was, and how high it stands in the frame. */
const PORTRAITS: Readonly<
  Partial<Record<GiftCode, readonly [age: Age, mood: Mood, high: number]>>
> = {
  "portrait-baby": ["baby", "asleep", 19],
  "portrait-young": ["littleOne", "lively", 22],
  "portrait-explorer": ["explorer", "proud", 24],
};
/** The sheet of a gift is 48 by 48, and the drawing of the hedgehog 304 by 376. */
const SHEET = 48;
const HEDGEHOG_SHAPE = 304 / 376;
/** Where the picture in a frame ends. */
const FRAME_ENDS = 41.5;

/** What shines when the lamps are lit, and where on its sheet its light is. */
const LIGHT_OF: Readonly<Partial<Record<GiftCode, readonly [x: number, y: number]>>> = {
  lantern: [24, 26],
  "moon-lamp": [24, 22],
  "mushroom-lamp": [24, 24],
  "star-lamp": [24, 19],
  "harbour-lamp": [24, 18],
  "light-bulb": [24, 18],
  "cloud-lamp": [24, 20],
};

/** Says whether a thing has a light of its own. */
export const shines = (code: string): boolean => code in LIGHT_OF;

interface GiftProps {
  readonly of: GiftCode;
  readonly box: Box;
  /** How bright the lamps are, from 0 to 1. */
  readonly lamps?: number;
}

/** Draws a gift into a drawing, as large as its box. */
export function Gift({ of, box, lamps = 0 }: GiftProps): ReactNode {
  const { x, y, width, height } = box;
  const scale = width / SHEET;
  const light = LIGHT_OF[of];
  const portrait = PORTRAITS[of];
  return (
    <>
      {light && lamps > 0 && (
        <g
          fill={ROOM_COLOURS.gold}
          opacity={lamps * 0.3}
          transform={`translate(${String(x + light[0] * scale)} ${String(y + light[1] * scale)})`}
        >
          <circle r={34 * scale} opacity=".5" />
          <circle r={25 * scale} />
        </g>
      )}
      <use href={drawingOfGift(of)} x={x} y={y} width={width} height={height} />
      {portrait && <Portrait of={portrait} box={box} scale={scale} />}
    </>
  );
}

interface PortraitProps {
  readonly of: readonly [age: Age, mood: Mood, high: number];
  readonly box: Box;
  readonly scale: number;
}

function Portrait({ of: [age, mood, high], box, scale }: PortraitProps): ReactNode {
  const wide = high * HEDGEHOG_SHAPE;
  return (
    <svg
      viewBox="0 0 304 376"
      x={box.x + ((SHEET - wide) / 2) * scale}
      y={box.y + (FRAME_ENDS - high) * scale}
      width={wide * scale}
      height={high * scale}
    >
      <HedgehogFigure age={age} mood={mood} />
    </svg>
  );
}

/** Draws a gift beside words. The name beside it says what it is. */
export function GiftIcon({ of }: { readonly of: GiftCode }): ReactNode {
  return (
    <svg className="gift-icon" viewBox="0 0 48 48" aria-hidden="true">
      <Gift of={of} box={{ x: 0, y: 0, width: SHEET, height: SHEET }} />
    </svg>
  );
}
