// A porthole in a wall that is seen from the side. Three things make it stand right, and each is needed: its ring lies in the wall, so it
// is slanted as everything else there; the ring stands out of the wall and the glass lies deep in it, so its thickness is seen; and what is
// outside does not belong to the wall, so the sea stays level and the sun round. How far each layer is moved says ../porthole.css.
import { type ReactNode, useId } from "react";
import { ROOM_COLOURS } from "../../room-colours.ts";
import { placeBy } from "../place-by.ts";
import { Shade } from "./shade.tsx";
import "../porthole.css";

/** So many rings lie behind each other between the wall and the face of the frame: near enough to look like one piece. */
const SIDES = [0, 0.2, 0.4, 0.6, 0.8] as const;

interface RoundWindowProps {
  /** Its middle on the wall. */
  readonly middle: { readonly x: number; readonly y: number };
  /** The radius of the glass. */
  readonly glass: number;
  /** The radius of the ring around it. */
  readonly rim: number;
  /** How dark the evening is on the frame, from 0 to 1. */
  readonly darkness: number;
  /** The face of the frame, in the units of the wall. */
  readonly frame: ReactNode;
  /** What is outside, around 0, 0. It is seen from the front, and has to be a quarter higher than the glass. */
  readonly children: ReactNode;
}

/** Draws it, in the units of the right wall. */
export function RoundWindow(props: RoundWindowProps): ReactNode {
  const { middle, glass, rim, darkness, frame, children } = props;
  const id = useId();
  const hole = `url(#${CSS.escape(id)})`;
  const { rimSide, rimDeep, rimEdge, light: white } = ROOM_COLOURS;
  return (
    <g transform={`translate(${String(middle.x)} ${String(middle.y)})`}>
      <clipPath id={id}>
        <circle r={glass} />
      </clipPath>
      <Shade darkness={darkness}>
        <circle r={rim} cx="1" cy="6" fill={ROOM_COLOURS.jarShade} opacity=".18" />
        {SIDES.map((step) => (
          <circle
            key={step}
            ref={placeBy({ "--room-step": step })}
            className="porthole-side"
            r={rim}
            fill={rimSide}
          />
        ))}
        <circle className="porthole-face" r={glass + 1} fill={rimDeep} />
      </Shade>
      <g className="porthole-face">
        <g clipPath={hole}>
          <g className="porthole-glass">
            <circle r={glass + 1.6} fill={rimEdge} />
            <g clipPath={hole}>
              <g className="porthole-view">{children}</g>
            </g>
            <path
              d={`M${String(-glass * 0.72)} ${String(-glass * 0.2)}Q${String(-glass * 0.6)} ${String(-glass * 0.62)} ${String(-glass * 0.16)} ${String(-glass * 0.76)}`}
              fill="none"
              stroke={white}
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".55"
            />
          </g>
        </g>
      </g>
      <Shade darkness={darkness}>
        <g className="porthole-face">
          <circle
            r={(glass + rim) / 2}
            fill="none"
            stroke={ROOM_COLOURS.goldShade}
            strokeWidth={rim - glass}
          />
          <g transform={`translate(${String(-middle.x)} ${String(-middle.y)})`}>{frame}</g>
        </g>
      </Shade>
    </g>
  );
}
