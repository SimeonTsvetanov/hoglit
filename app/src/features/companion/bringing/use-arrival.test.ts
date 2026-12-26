import { expect, it } from "vitest";
import type { UnderWay } from "../../../shell/import/index.ts";
import { showNext, type ShownArrival } from "./use-arrival.ts";

const WALDEN = { title: "Walden", cover: undefined };
const NONE: UnderWay = { state: "none" };

const coming = (part: number, book: typeof WALDEN | undefined, number = 1): UnderWay => ({
  state: "coming",
  isUnasked: false,
  progress: { name: "a.epub", number, count: 2, part, book },
});

/** Shows one state after the other. */
const follow = (...states: readonly UnderWay[]): ShownArrival | undefined =>
  states.reduce<ShownArrival | undefined>((shown, now) => showNext(shown, now), undefined);

it("keeps the cover until the next book is known", () => {
  expect(follow(coming(0.2, WALDEN), coming(0.5, undefined, 2))).toEqual({
    part: 0.5,
    number: 2,
    count: 2,
    isThere: false,
    book: WALDEN,
  });
});

it("stays with the book that has come, also when the shelf has put its note away", () => {
  const over: UnderWay = { state: "over", addedCount: 1 };
  expect(follow(coming(0.9, WALDEN), over, NONE)).toMatchObject({ isThere: true, book: WALDEN });
});

it("shows nothing when nothing is on its way, or nothing new has come", () => {
  expect(follow(NONE)).toBeUndefined();
  expect(follow(coming(0.9, WALDEN), { state: "over", addedCount: 0 })).toBeUndefined();
});

it("begins anew with the next import", () => {
  const over: UnderWay = { state: "over", addedCount: 1 };
  expect(follow(over, { state: "coming", progress: undefined, isUnasked: false })).toMatchObject({
    part: 0,
    isThere: false,
  });
});
