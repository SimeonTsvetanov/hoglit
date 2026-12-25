// The lighthouse on the floor: one floor higher with each step of this month, and alight on a day whose step is made.
import type { ReactNode } from "react";
import { ROOM_COLOURS } from "../../room-colours.ts";

const { ember, emberShade, tower, towerShade, rock, rockLight, sea, foam, gold, goldLight, ink } =
  ROOM_COLOURS;

/** The middle of its foot on the picture of the room. */
const FOOT = "translate(354 662)";
/** So high are all floors together at most, and one of them: the first days are seen from afar, and a whole month has room. */
const MOST = { all: 104, one: 9 };
/** Half its width at the foot, and how much it loses with each pixel upwards. */
const HALF = 15;
const SLOPE = 0.05;

interface LighthouseProps {
  /** The steps of this month. */
  readonly floors: number;
  readonly isLit: boolean;
}

/** Draws the rock in its bit of sea, the floors and the lantern on top of them. */
export function Lighthouse({ floors, isLit }: LighthouseProps): ReactNode {
  const height = Math.min(MOST.one, MOST.all / Math.max(1, floors));
  return (
    <g transform={FOOT}>
      <ellipse cy="5" rx="33" ry="13" fill={emberShade} opacity=".2" />
      <ellipse rx="31" ry="12" fill={sea} />
      <path
        d="M-25 3Q-20 -1 -15 3M12 7Q17 3 22 6M-6 9Q-1 6 4 9"
        stroke={foam}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M-21 0Q-20 -9 -11 -10H11Q20 -10 21 -1Q12 7 0 7Q-14 7 -21 0Z" fill={rock} />
      <path d="M-21 0Q-20 -9 -11 -10H3Q-7 -7 -8 5Q-16 4 -21 0Z" fill={rockLight} />
      <g transform="translate(0 -6)">
        {Array.from({ length: floors }, (_, index) => (
          <Floor key={index} from={index * height} height={height} isRed={index % 2 === 0} />
        ))}
        <Lantern at={floors * height} isLit={isLit} />
      </g>
    </g>
  );
}

const halfAt = (height: number): number => HALF - height * SLOPE;

/** So far does the round edge of a floor hang down in front. */
const HANG = 4;

/** One floor: a round band, with its right side in the shade. */
function Floor({
  from,
  height,
  isRed,
}: {
  readonly from: number;
  readonly height: number;
  readonly isRed: boolean;
}): ReactNode {
  const to = from + height;
  const [low, high] = [halfAt(from), halfAt(to)];
  return (
    <>
      <path
        d={writePath`M${-low} ${-from}L${-high} ${-to}Q0 ${2 * HANG - to} ${high} ${-to}L${low} ${-from}Q0 ${2 * HANG - from} ${-low} ${-from}Z`}
        fill={isRed ? ember : tower}
      />
      <path
        // From a quarter of the way to the right edge on, where the round edge hangs a sixteenth less.
        d={writePath`M${low / 4} ${HANG * 0.94 - from}L${high / 4} ${HANG * 0.94 - to}Q${high * 0.62} ${HANG * 0.75 - to} ${high} ${-to}L${low} ${-from}Q${low * 0.62} ${HANG * 0.75 - from} ${low / 4} ${HANG * 0.94 - from}Z`}
        fill={isRed ? emberShade : towerShade}
      />
    </>
  );
}

/** Writes the numbers of a path with one digit behind the point. */
const writePath = (texts: TemplateStringsArray, ...numbers: readonly number[]): string =>
  String.raw({ raw: texts }, ...numbers.map((number) => number.toFixed(1)));

/** What fills the beams. Their id is of this drawing alone: the page has one lighthouse. */
const paintOf = (id: string): string => `url(#${id})`;

/** The gallery, the glass and the roof. */
function Lantern({ at, isLit }: { readonly at: number; readonly isLit: boolean }): ReactNode {
  return (
    <g transform={`translate(0 ${(-at).toFixed(1)})`}>
      {isLit && (
        <>
          <radialGradient
            id="lighthouse-beam"
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="-10"
            r="62"
          >
            <stop stopColor={goldLight} stopOpacity=".95" />
            <stop offset="1" stopColor={goldLight} stopOpacity="0" />
          </radialGradient>
          <path d="M0 -10L-62 -28V8ZM0 -10L62 -28V8Z" fill={paintOf("lighthouse-beam")} />
          <circle cy="-10" r="16" fill={gold} opacity=".35" />
        </>
      )}
      <path d="M-14 0Q0 8 14 0V-4H-14Z" fill={ink} />
      <ellipse cy="-4" rx="14" ry="4" fill={rock} />
      <path d="M-7.5 -4V-16H7.5V-4Q0 -1 -7.5 -4Z" fill={isLit ? gold : foam} />
      <path d="M-7.5 -4V-16M0 -2.5V-16M7.5 -4V-16" stroke={ink} strokeWidth="1.3" />
      <path d="M-10.5 -15Q-7 -24 0 -25Q7 -24 10.5 -15Q0 -11 -10.5 -15Z" fill={ember} />
      <path d="M3 -13.2Q4 -20 0 -25Q7 -24 10.5 -15Q7 -13.6 3 -13.2Z" fill={emberShade} />
      <path d="M0 -25V-30" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  );
}
