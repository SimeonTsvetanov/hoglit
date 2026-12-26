// What swims below the dock: faint books that pass by, and the one of the reader, which bites.
import { BITE } from "./fishing-run.ts";
import { type Parts, show } from "./find-parts.ts";
import { mix, moveTo, type Point, smooth, write } from "./measures.ts";
import { HEIGHT, type Stage } from "./stage.ts";

/** Moves the faint books. Each has its own depth, size, speed and way. */
export function drawSwimmers(swimmers: readonly SVGElement[], stage: Stage, time: number): void {
  const wide = stage.width + 160;
  for (const [at, swimmer] of swimmers.entries()) {
    const way = at % 2 === 0 ? -1 : 1;
    const speed = 13 + ((at * 7) % 5) * 6;
    const passed = at * 0.37 * wide + way * speed * time;
    const x = (((passed % wide) + wide) % wide) - 80;
    const deep = stage.sea + 52 + ((at * 61) % (HEIGHT - stage.sea - 74));
    const size = 0.62 + (at % 3) * 0.2;
    const turn = write(Math.sin(time * 1.3 + at + 1) * 6);
    swimmer.setAttribute(
      "transform",
      `${moveTo(x, deep + Math.sin(time * 1.3 + at) * 7)} scale(${(way * size).toFixed(2)} ${size.toFixed(2)}) rotate(${turn})`,
    );
  }
}

/**
 * Moves the book of the reader out of the deep to the hook, and lets it fight there.
 *
 * @param bite - Since when it bites; `undefined` while it is not in the water.
 * @returns Where it stands: the middle of its lower edge.
 */
export function drawBiter(
  { biter, fin }: Pick<Parts<"biter" | "fin">, "biter" | "fin">,
  bite: number | undefined,
  hook: Point,
  tug: number,
): Point | undefined {
  show(biter, bite !== undefined);
  if (bite === undefined) return undefined;
  const come = smooth(bite / BITE.comes);
  const x = mix(-60, hook[0] - 44, come);
  const y = mix(HEIGHT - 40, hook[1] + 16, come);
  const turn = write(mix(-14, 6, come) + tug * 7);
  const size = mix(0.5, 0.72, come).toFixed(2);
  biter.setAttribute("transform", `${moveTo(x, y)} rotate(${turn}) scale(${size})`);
  biter.setAttribute("opacity", mix(0.15, 1, come).toFixed(2));
  const beat = (0.7 + Math.sin(bite * 22) * 0.3).toFixed(2);
  fin.setAttribute("transform", `translate(-46 0) scale(${beat} 1)`);
  return [x, y + 44];
}
