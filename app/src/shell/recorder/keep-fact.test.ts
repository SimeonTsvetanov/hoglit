// Each recorded event becomes one fact, sent by a module that is made up for the test.
import type { EventPayload } from "@app/core/contracts";
import { FACT, RECORDED_EVENTS, type RecordedEvent } from "@app/core/sessions";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shellRecorder } from "./index.ts";
import { type Cells, EVENING, openWindow, pass } from "./test/reader-window.ts";

// because the recorder keeps whatever an event carries, and does not look at it
const PAYLOAD = { made: "up" } as unknown as EventPayload<RecordedEvent>;

const ANY_ID: unknown = expect.any(String);

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING + 5 * 3_600_000 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("an event of the list", () => {
  it.each(RECORDED_EVENTS)("%s becomes one fact, with the day and the time zone", async (name) => {
    const cells: Cells = new Map();
    const { send, told } = openWindow(cells);
    send(name, PAYLOAD);
    await pass(0);
    expect(told).toEqual([]);
    expect(await createMemoryStorage({ cells }).list(FACT)).toEqual({
      ok: true,
      value: {
        records: [
          {
            id: ANY_ID,
            version: 5,
            what: name,
            details: { made: "up" },
            at: Date.UTC(2026, 11, 23, 23),
            day: "2026-12-24",
            timeZone: "Europe/Sofia",
            utcOffsetMinutes: 120,
          },
        ],
        unread: [],
      },
    });
  });

  it("becomes a fact of its own each time", async () => {
    const cells: Cells = new Map();
    const { send } = openWindow(cells);
    for (const name of ["Бодил", "Ежко"]) send("companion.renamed", { name });
    await pass(0);
    const facts = await createMemoryStorage({ cells }).list(FACT);
    expect(facts).toMatchObject({
      value: { records: [{ details: { name: "Бодил" } }, { details: { name: "Ежко" } }] },
    });
  });

  it("is told to the reader when its fact is refused, once for each reason", async () => {
    const reasons = ["STORAGE_BLOCKED", "STORAGE_FULL", "STORAGE_FULL"] as const;
    let calls = 0;
    const { send, told } = openWindow(new Map(), (sound) => ({
      ...sound,
      add: () =>
        Promise.resolve({ ok: false, error: { code: reasons[calls++] ?? "STORAGE_FULL" } }),
    }));
    for (const name of ["a", "b", "c"]) {
      send("companion.renamed", { name });
      await pass(0);
    }
    expect(told).toEqual([{ code: "STORAGE_BLOCKED" }, { code: "STORAGE_FULL" }]);
  });
});

it("the recorder hears the list and nothing else", () => {
  expect(Object.keys(shellRecorder.hears)).toEqual([...RECORDED_EVENTS]);
});
