// Moves the hedgehog as a ball: how it rolls itself up, bounces home, and comes rolling to unroll beside a book.
import { ballOf, type Box, wayHome } from "./ball.ts";
import { move } from "./pieces.ts";
import type { Table } from "./set-table.ts";

/** How long it takes to roll itself up or to unroll, in milliseconds. */
export const CURL_MS = 130;
/** How long it takes to bounce home, in milliseconds. */
export const HOME_MS = 560;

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

/** Turns the hedgehog into the ball, done at `until`. */
export function rollUp({ element }: Ball, figure: HTMLElement, until: number): void {
  const delay = until - CURL_MS;
  figure.animate(
    { opacity: [1, 0], scale: ["1", "0.72"] },
    { delay, duration: CURL_MS * 0.7, fill: "forwards" },
  );
  element.animate(
    { opacity: [0, 1], scale: ["0.86 1.1", "1.1 0.9"] },
    { delay, duration: CURL_MS, fill: "both", easing: "ease-out" },
  );
}

/** Lets the hedgehog come out of a ball that lies where it will stand, wherever that has just rolled to. */
export function unroll(ball: HTMLElement, figure: HTMLElement): void {
  ball.animate(
    [
      { opacity: 1, offset: 0.5 },
      { opacity: 0, transform: "none", scale: "0.9 1.15" },
    ],
    { duration: CURL_MS, fill: "forwards" },
  );
  figure.animate(
    { opacity: [0, 1], scale: ["0.72", "1.06", "1"] },
    { duration: 2 * CURL_MS, easing: "ease-out" },
  );
}

/** Lets the ball bounce into the boat, from the moment `begin` on. */
export function goHome({ element, box }: Ball, home: Box | undefined, begin: number): void {
  element.animate({ scale: ["1.1 0.9", "1"] }, { delay: begin, duration: 160, fill: "forwards" });
  element.animate(
    wayHome(box, home, window.innerWidth).map(({ x, y, size, turned }) => ({
      transform: `${move(x, y)} scale(${size.toFixed(4)}) rotate(${turned.toFixed(0)}deg)`,
    })),
    { delay: begin, duration: HOME_MS, fill: "forwards" },
  );
}

/** Lets the ball come rolling from the right, and unroll there. The hedgehog itself is not seen before. */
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
