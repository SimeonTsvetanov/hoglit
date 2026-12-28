// A porthole in a wall that is seen from the side. Three things make it stand right, and each is needed: its ring lies in the wall, so it
// is slanted as everything else there; the ring stands out of the wall and the glass lies deep in it, so its thickness is seen; and the
// lines of the sea run as those of the floor, for this world is seen from above, where no line is level. Only a ball, the sun or the moon,
// looks the same from every side: `Ball` draws it. How far each layer is moved says ../porthole.css.
import { type ReactNode, useId } from "react";
import { ROOM_COLOURS } from "../../room-colours.ts";
import { Shade } from "./shade.tsx";
import "../porthole.css";

/**
 * So many rings lie behind each other between the wall and the face of the frame: near enough to look like one piece. How far
 * each stands out of the wall says ../porthole.css by its number. A ring knows it from the beginning: a number that came a
 * moment after the ring made every ring slide to its place while the cabin came, and the phone drew the wall anew in each frame.
 */
const SIDES = [0, 1, 2, 3, 4] as const;

/**
 * How wide the way through the wall is drawn around the glass: a little more than is ever seen of it. It is painted over the sea and not cut
 * out of it: a round cut within a round cut came out as a rectangle on a phone, and the water ran over the ring.
 */
const WAY = 20;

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
  /** What is outside, around 0, 0, in the units of the wall. It has to reach past the glass on every side. */
  readonly children: ReactNode;
}

interface BallProps {
  /** Its middle, in the units of what is outside. */
  readonly x: number;
  readonly y: number;
  readonly children: ReactNode;
}

/** Draws what is round from every side, around 0, 0: it takes back the slant of the wall. */
export function Ball({ x, y, children }: BallProps): ReactNode {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <g className="porthole-ball">{children}</g>
    </g>
  );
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
          <circle key={step} className="porthole-side" data-step={step} r={rim} fill={rimSide} />
        ))}
      </Shade>
      <g className="porthole-face">
        <g clipPath={hole}>
          <g className="porthole-glass">
            {children}
            <path
              d={`M${String(-glass * 0.72)} ${String(-glass * 0.2)}Q${String(-glass * 0.6)} ${String(-glass * 0.62)} ${String(-glass * 0.16)} ${String(-glass * 0.76)}`}
              fill="none"
              stroke={white}
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".55"
            />
            <Shade darkness={darkness}>
              <circle r={glass + WAY / 2} fill="none" stroke={rimDeep} strokeWidth={WAY} />
              <circle r={glass + 0.8} fill="none" stroke={rimEdge} strokeWidth="1.6" />
            </Shade>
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
