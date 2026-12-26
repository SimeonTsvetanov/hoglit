// How sparks fly out of a point: in a fan upwards, no two alike, and always the same, so that a test can look at them. Only numbers.

/** One spark, in units of the width of what it bursts from. */
export interface Spark {
  readonly shape: "heart" | "star" | "paper";
  /** How far to the side and up it is thrown. */
  readonly x: number;
  readonly up: number;
  readonly size: number;
  /** How far it turns until it is gone, in degrees. */
  readonly turned: number;
}

const SHAPES = ["star", "heart", "paper"] as const;
/** The fan is open so wide, in degrees. */
const FAN = 210;
/** The golden section: what is spread by it never comes in rows. */
const GOLDEN = 0.618;

/** Lists so many of them. */
export function sparkWays(count: number): readonly Spark[] {
  return Array.from({ length: count }, (_, at) => {
    const angle = (((at + 0.5) / count - 0.5) * FAN * Math.PI) / 180;
    const far = 0.55 + 0.45 * ((at * GOLDEN) % 1);
    return {
      shape: SHAPES[at % SHAPES.length] ?? "star",
      x: Math.sin(angle) * far,
      up: Math.cos(angle) * far,
      size: 0.7 + 0.5 * ((at * GOLDEN * 2) % 1),
      turned: (at % 2 === 0 ? 1 : -1) * (120 + 200 * ((at * GOLDEN) % 1)),
    };
  });
}
