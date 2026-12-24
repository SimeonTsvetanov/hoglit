// What is around the room: the sky with its clouds or stars, and the sea on which the open book swims.
import type { ReactNode } from "react";
import type { Placing } from "../camera.ts";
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
const WAVE = "M-60 8Q-30 1 0 8T60 8T120 8T180 8T240 8T300 8T360 8T420 8T480 8V900H-60Z";
const GLINTS =
  "M24 34h30M120 52h22M214 30h34M310 46h26M66 84h34M176 98h20M276 88h36M356 74h20M20 128h22M130 142h32M240 134h20M330 150h30";
/** Where on the picture of the room the water begins, behind the book and before it. */
const BEHIND_BOOK = 556;
const BEFORE_BOOK = 742;

/** Names a gradient of the drawing as what fills a shape. */
const paintOf = (id: string): string => `url(#${id})`;
const inPercent = (value: number): string => `${String(value)}%`;

interface SkyProps {
  readonly light: RoomLight;
  /** Where the picture of the room lies on the page. */
  readonly room: Placing;
}

/** Draws everything behind the room. */
export function Sky({ light, room }: SkyProps): ReactNode {
  const { sky, darkness } = light;
  return (
    <>
      <svg className="room-sky" aria-hidden="true">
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
        <g fill={ROOM_COLOURS.light} opacity={0.85 - darkness * 0.7}>
          {CLOUDS.map(([left, top, width]) => (
            <svg
              key={left}
              x={inPercent(left)}
              y={inPercent(top)}
              width={width}
              height={width / 2}
              viewBox="0 0 96 36"
              overflow="visible"
            >
              <path className="room-drift" d={CLOUD} />
            </svg>
          ))}
        </g>
      </svg>
      <Sea light={light} room={room} begins={BEHIND_BOOK} />
    </>
  );
}

/** The wave before the book. It covers the lower edge of the pages. */
export function FrontWave(props: SkyProps): ReactNode {
  return <Sea {...props} begins={BEFORE_BOOK} />;
}

function Sea({
  light: { water },
  room,
  begins,
}: SkyProps & { readonly begins: number }): ReactNode {
  const id = `room-sea-${String(begins)}`;
  return (
    <svg
      ref={placeBy({ "--room-sea-top": `${String(room.y + begins * room.scale)}px` })}
      className="room-sea"
      viewBox="0 0 400 844"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop offset="0" stopColor={water[0]} />
          <stop offset=".34" stopColor={water[1]} />
        </linearGradient>
      </defs>
      <path
        className="room-drift"
        d={WAVE}
        fill={paintOf(id)}
        opacity={begins === BEFORE_BOOK ? 0.86 : 1}
      />
      <path
        className="room-drift room-drift--back"
        d={GLINTS}
        stroke={ROOM_COLOURS.light}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity=".28"
      />
    </svg>
  );
}
