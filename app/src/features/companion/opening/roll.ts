// Moves the hedgehog as a ball: how it rolls itself up, bounces home, and comes rolling to unroll beside a book.
// The browser moves a piece by itself, beside the work of the page, only while one thing moves it in one way (docs/DECISIONS.md,
// 2026-12-28). A scene tells several of these ahead for the same hedgehog and the same ball, each with its moment. So every one of them
// moves a piece in a way that none of the others uses: see at each.
import { ballOf, type Box, roundingOn, SQUASHED, wayHome } from "./ball.ts";
import { move } from "./pieces.ts";
import type { Table } from "./set-table.ts";

/** How long it takes to roll itself up or to unroll, in milliseconds. */
export const CURL_MS = 130;
/** How long it takes to bounce home, in milliseconds. */
export const HOME_MS = 560;
/** How long it takes to become round again as it bounces off, in milliseconds. */
const ROUND_MS = 160;

/** The ball, in its place beside the book. */
export interface Ball {
  readonly element: HTMLElement;
  readonly box: Box;
}

/** Puts the ball where the hedgehog stands. `undefined`: the scene was drawn without one. */
export function layBall(layer: HTMLElement, { figure }: Pick<Table, "figure">): Ball | undefined {
  const element = layer.querySelector<HTMLElement>(".opening-ball");
  if (element === null) return undefined;
  const box = ballOf(figure);
  Object.assign(element.style, {
    left: `${String(box.left)}px`,
    top: `${String(box.top)}px`,
    width: `${String(box.width)}px`,
  });
  return { element, box };
}

/**
 * Turns the hedgehog into the ball, done at `until`. The ball stays squashed as it lies there: this is the one that changes its
 * `scale`, and `goHome` makes it round again inside its own movement.
 */
export function rollUp({ element }: Ball, figure: HTMLElement, until: number): void {
  const delay = until - CURL_MS;
  figure.animate(
    { opacity: [1, 0], scale: ["1", "0.72"] },
    { delay, duration: CURL_MS * 0.7, fill: "forwards" },
  );
  element.animate(
    { opacity: [0, 1], scale: ["0.86 1.1", `${String(SQUASHED.wide)} ${String(SQUASHED.high)}`] },
    { delay, duration: CURL_MS, fill: "both", easing: "ease-out" },
  );
}

/**
 * Lets the hedgehog come out of a ball that lies where it will stand, wherever that has just rolled to.
 *
 * The ball may rock or roll until now: that ends where it is, and this goes on from there. The hedgehog appears by its `filter` and
 * grows by its `transform`, because its `opacity` and its `scale` belong to `rollUp`, which the same scene may have told ahead for it.
 */
export function unroll(ball: HTMLElement, figure: HTMLElement): void {
  const { opacity, transform, scale } = getComputedStyle(ball);
  for (const other of ball.getAnimations()) {
    if (other.playState !== "finished") other.cancel();
  }
  ball.animate(
    [
      { opacity, transform, scale, offset: 0 },
      { opacity: 1, offset: 0.5 },
      { opacity: 0, transform: "none", scale: "0.9 1.15", offset: 1 },
    ],
    { duration: CURL_MS, fill: "forwards" },
  );
  figure.animate(
    {
      filter: ["opacity(0)", "opacity(1)"],
      transform: ["scale(0.72)", "scale(1.06)", "scale(1)"],
    },
    { duration: 2 * CURL_MS, easing: "ease-out" },
  );
}

/**
 * Lets the ball bounce into the boat, from the moment `begin` on. One movement of its `transform`: its way, and over that the squash
 * of `rollUp` taken back in the first moments, so that it becomes round as it bounces off. What stands first in a `transform` lies
 * over all the rest, as the `scale` of the ball does.
 */
export function goHome({ element, box }: Ball, home: Box | undefined, begin: number): void {
  const steps = roundingOn(wayHome(box, home, window.innerWidth), ROUND_MS / HOME_MS);
  element.animate(
    steps.map(({ part, wide, high, x, y, size, turned }) => ({
      offset: part,
      transform: `scale(${wide.toFixed(4)}, ${high.toFixed(4)}) ${move(x, y)} scale(${size.toFixed(4)}) rotate(${turned.toFixed(1)}deg)`,
    })),
    { delay: begin, duration: HOME_MS, fill: "forwards" },
  );
}

/**
 * Lets the ball come rolling from the right, and unroll there. The hedgehog itself is not seen before. The ball rolls by its
 * `transform` and unrolls by its `opacity` and `scale`: three ways, each used once.
 */
export function rollIn(
  { element, box }: Ball,
  figure: HTMLElement,
  { begin, until }: { readonly begin: number; readonly until: number },
): void {
  const duration = until - begin - CURL_MS;
  const far = window.innerWidth - box.left;
  element.animate(
    { transform: [`${move(far, 0)} rotate(400deg)`, "none"] },
    { delay: begin, duration, fill: "both", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
  );
  const way = { delay: until - CURL_MS, duration: CURL_MS, fill: "both" } as const;
  element.animate({ opacity: [1, 0], scale: ["1", "0.9 1.15"] }, way);
  figure.animate({ opacity: [0, 1], scale: ["0.72", "1"] }, { ...way, easing: "ease-out" });
}
