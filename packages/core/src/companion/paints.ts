// The paints: each reward for hours brings one. So whoever reads long sees it in the cabins, and nothing has to be bought.

/** What a paint is for: all that is of wood in a cabin, or all that is of cloth. */
export type PaintMaterial = "wood" | "cloth";

interface PaintRow {
  /** Its permanent code. Never renamed: it lies on the devices of readers. */
  readonly code: string;
  readonly material: PaintMaterial;
  /** The reward of `core.rewards` that brings it. */
  readonly reward: `hours-${number}`;
}

/** All paints, that of the fewest hours first. */
export const PAINTS = [
  { code: "paint.cloth.sunny", material: "cloth", reward: "hours-5" },
  { code: "paint.wood.snow", material: "wood", reward: "hours-10" },
  { code: "paint.wood.honey", material: "wood", reward: "hours-25" },
  { code: "paint.cloth.sea-green", material: "cloth", reward: "hours-50" },
  { code: "paint.cloth.berry", material: "cloth", reward: "hours-100" },
  { code: "paint.wood.walnut", material: "wood", reward: "hours-200" },
  { code: "paint.cloth.sky", material: "cloth", reward: "hours-300" },
  { code: "paint.wood.mint", material: "wood", reward: "hours-500" },
  { code: "paint.cloth.midnight", material: "cloth", reward: "hours-750" },
  { code: "paint.wood.rose", material: "wood", reward: "hours-1000" },
  { code: "paint.cloth.gold", material: "cloth", reward: "hours-2000" },
  { code: "paint.wood.gold", material: "wood", reward: "hours-3000" },
] as const satisfies readonly PaintRow[];

/** The permanent code of a paint. */
export type PaintCode = (typeof PAINTS)[number]["code"];

/** Lists the paints that these rewards have brought, that of the fewest hours first. */
export function paintsOf(earned: ReadonlySet<string>): readonly PaintCode[] {
  return PAINTS.filter(({ reward }) => earned.has(reward)).map(({ code }) => code);
}

/** Tells a paint of this list from one that only a newer version of the app knows. */
export const isPaintCode = (code: string | undefined): code is PaintCode =>
  PAINTS.some((paint) => paint.code === code);
