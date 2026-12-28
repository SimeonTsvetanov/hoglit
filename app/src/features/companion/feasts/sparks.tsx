// The sparks of a feast, out of sight until `burst` throws them.
import type { ReactNode } from "react";
import sheet from "./sparks.svg";
import { sparkWays } from "./spark-ways.ts";
import "./sparks.css";

const SPARKS = sparkWays(15);
const FLY_MS = 900;

/**
 * Draws them, all in one point. Each is a box around its drawing, and `burst` throws the box: a phone moves a box as a finished
 * picture, and a drawing it would draw anew in every frame (docs/DECISIONS.md, 2026-12-28).
 */
export function Sparks(): ReactNode {
  return (
    <div className="feast-sparks">
      {SPARKS.map(({ shape, x }) => (
        <span key={`${shape} ${x.toFixed(3)}`}>
          <svg>
            <use href={`${sheet}#${shape}`} />
          </svg>
        </span>
      ))}
    </div>
  );
}

/** Draws one of them, for the wings: all come from one sheet. */
export function SparkShapes(): ReactNode {
  return <use href={`${sheet}#${SPARKS[0]?.shape ?? "star"}`} />;
}

/** Where they burst, in CSS pixels of the window, and how far they fly. */
interface Burst {
  readonly x: number;
  readonly y: number;
  readonly far: number;
  readonly delay: number;
}

/** Throws the sparks that are drawn in this layer: up, and down again while they fade. */
export function burst(layer: HTMLElement, { x, y, far, delay }: Burst): void {
  layer.querySelectorAll<HTMLElement>(".feast-sparks > span").forEach((drawn, at) => {
    const spark = SPARKS[at];
    if (spark === undefined) return;
    const step = (part: number, falls: number, size: number): string =>
      [
        `translate(${(x + spark.x * far * part).toFixed(1)}px, ${(y - spark.up * far * part + falls * far).toFixed(1)}px)`,
        `rotate(${(spark.turned * part).toFixed(0)}deg)`,
        `scale(${(spark.size * size).toFixed(3)})`,
      ].join(" ");
    drawn.animate(
      [
        { transform: step(0.1, 0, 0.2), opacity: 1, easing: "cubic-bezier(0.1, 0.8, 0.4, 1)" },
        { transform: step(0.9, 0, 1), opacity: 1, offset: 0.45, easing: "ease-in" },
        { transform: step(1.1, 0.35, 0.8), opacity: 0 },
      ],
      { delay, duration: FLY_MS },
    );
  });
}
