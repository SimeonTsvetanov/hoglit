import { REWARDS, SEAL_DAYS } from "@app/core/rewards";
import { expect, it } from "vitest";
import emblems from "./emblems.svg?raw";
import bg from "./names/emblems-bg.json";
import en from "./names/emblems-en.json";

it("draws every reward and every seal, and nothing else", () => {
  const drawn = [...emblems.matchAll(/<symbol id="([^"]+)"/g)].map(([, name]) => name);
  const needed = [
    ...REWARDS.map(({ code }) => `reward-${code}`),
    ...Object.keys(SEAL_DAYS).map((metal) => `seal-${metal}`),
  ];
  expect(drawn.toSorted()).toEqual(needed.toSorted());
});

it.each([
  ["en", en],
  ["bg", bg],
])(
  "gives every reward a name of its own, and besides them only the sentences (%s)",
  (_language, words) => {
    const named = Object.entries(words).filter(([key]) => !key.startsWith("how."));
    expect(named.map(([code]) => code).toSorted()).toEqual(
      REWARDS.map(({ code }) => code).toSorted(),
    );
    expect(new Set(named.map(([, name]) => name)).size).toBe(REWARDS.length);
  },
);
