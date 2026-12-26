import type { GivenFile } from "@app/platform/files";
import { expect, it } from "vitest";
import type { ImportProgress } from "./import-books.ts";
import { createTellers } from "./tell-progress.ts";

const fileOf = (size: number): GivenFile => ({
  name: "a.epub",
  size,
  read: () => Promise.reject(new Error("Nobody reads it.")),
});

it("counts a book for as much as it has bytes", () => {
  const seen: ImportProgress[] = [];
  const [small, large] = createTellers([fileOf(100), fileOf(900)], (now) => seen.push(now));
  small?.begin("small.epub");
  small?.known({ title: "Small", cover: undefined });
  small?.kept(100);
  large?.begin("large.m4b");
  large?.kept(450);
  expect(seen.map(({ name, number, count, part }) => [name, number, count, part])).toEqual([
    ["small.epub", 1, 2, 0],
    ["small.epub", 1, 2, 0],
    ["small.epub", 1, 2, 0.1],
    ["large.m4b", 2, 2, 0.1],
    ["large.m4b", 2, 2, 0.55],
  ]);
  expect(seen.map(({ book }) => book?.title)).toEqual([
    undefined,
    "Small",
    "Small",
    undefined,
    undefined,
  ]);
});

it("does not divide by nothing when every file is empty", () => {
  const seen: ImportProgress[] = [];
  createTellers([fileOf(0)], (now) => seen.push(now))[0]?.begin("empty.epub");
  expect(seen[0]?.part).toBe(0);
});
