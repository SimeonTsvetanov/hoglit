import { readFor, recordsWith } from "@app/core/metrics/kit";
import { REWARDS, SEAL_DAYS } from "@app/core/rewards";
import { expect, it } from "vitest";
import { fillCabinet } from "./cabinet.ts";
import { NAME_OF } from "./names.ts";
import emblems from "./pictures/emblems.svg?raw";
import bg from "./cabinet-words/cabinet-bg.json";
import en from "./cabinet-words/cabinet-en.json";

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
])("gives no two rewards the same name (%s)", (_language, words) => {
  const names = REWARDS.map(({ code }) => words[NAME_OF[code]]);
  expect(new Set(names).size).toBe(REWARDS.length);
});

it("knows which rewards are earned, which are new, and since when", () => {
  const records = recordsWith({ sessions: [readFor(35)] });
  const day = records.today;
  const fact = { what: "reward.earned", at: 0, day, timeZone: "Europe/Sofia", utcOffsetMinutes: 0 };
  const { rewards, unseen } = fillCabinet(
    { ...records, facts: [{ id: "a", version: 5, ...fact, details: { code: "day-30" } }] },
    new Map([
      ["day-1", true],
      ["day-30", false],
      ["from-a-newer-version", false],
    ]),
  );
  expect(rewards.filter(({ isEarned }) => isEarned)).toMatchObject([
    { reward: { code: "day-1" }, day: undefined },
    { reward: { code: "day-30" }, day },
  ]);
  expect(unseen).toEqual(["day-30"]);
});

it("offers three rewards that come next, never one that is earned", () => {
  const records = recordsWith({ sessions: [readFor(35)] });
  const { near } = fillCabinet(records, new Map([["day-1", true]]));
  expect(near).toHaveLength(3);
  expect(near.every(({ isEarned }) => !isEarned)).toBe(true);
});
