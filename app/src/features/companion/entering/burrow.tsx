// What is seen while the hedgehog goes into its room: the hill in which it lives, a round door, and the hedgehog before it. The hill has a
// hole where the door is, and the room is seen through it.
import type { ReactNode, Ref } from "react";
import { Figure, type FigureProps, Paws } from "../bringing/figure.tsx";
import { SHEET_SIZE } from "../opening/poses.ts";
import { ROOM_COLOURS } from "../room/room-colours.ts";
import { Shade } from "../room/ui/drawings/shade.tsx";
import { Sky } from "../room/ui/sky.tsx";
import { useRoomLight } from "../room/ui/use-room-light.ts";
import lamps from "./burrow-lit.svg";
import hill from "./burrow.svg";
import door from "./door.svg";
import "./entering.css";

/** The door on its own sheet: a circle around the middle. */
const DOOR = "-100 -100 200 200";
/** The hill reaches so far from the middle of the door, on every side: beyond the edges of the widest page. */
const HILL = { x: -1300, y: -1300, width: 2600, height: 2600 } as const;
/** The lantern and the small window, lit: over the evening, as the lamps in the room. */
const LAMPS = { x: -400, y: -200, width: 800, height: 400 } as const;
/** What has a lamp of its own is not as dark as the hill. */
const LIT = 0.35;

interface BurrowProps extends FigureProps {
  readonly ref: Ref<HTMLDivElement>;
}

/** Draws it over the page. Outside it is as light as the window of the room will show it. */
export function Burrow({ ref, ...figure }: BurrowProps): ReactNode {
  const { light } = useRoomLight();
  return (
    // `flight` as every scene has it: for the tests, and for whoever looks for it in the tools of the browser.
    <div className="flight entering" aria-hidden="true" ref={ref}>
      <div className="entering-world">
        <svg className="entering-at-door entering-glow" viewBox={DOOR}>
          <circle r="100" fill={ROOM_COLOURS.goldLight} />
        </svg>
        <div className="entering-front">
          <div className="entering-wall">
            <Sky light={light} />
            <svg className="entering-at-door" viewBox={DOOR}>
              <Shade darkness={light.darkness}>
                <image href={hill} {...HILL} />
              </Shade>
              <image href={lamps} {...LAMPS} opacity={light.lamps} />
            </svg>
          </div>
          <div className="entering-at-door entering-door">
            <svg viewBox={DOOR}>
              <Shade darkness={light.darkness * LIT}>
                <image href={door} x="-100" y="-100" width="200" height="200" />
              </Shade>
            </svg>
          </div>
        </div>
        <div className="entering-figure">
          <svg viewBox={`0 0 ${String(SHEET_SIZE)} ${String(SHEET_SIZE)}`}>
            <Figure {...figure} />
            <Paws />
          </svg>
        </div>
      </div>
    </div>
  );
}
