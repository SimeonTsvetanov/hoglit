import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addByHand, removeByHand } from "./index.ts";
import {
  type Cells,
  EVENING,
  openTheBook,
  openWindow,
  pass,
  readSessions,
  SECOND,
} from "./test/reader-window.ts";

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

it("keeps what a reader writes down, and takes back only that", async () => {
  const cells: Cells = new Map();
  const { context } = openWindow(cells);
  const book = openTheBook(openWindow(cells).context);
  await pass(SECOND);
  await book.close();
  const own = (await readSessions(cells)).closed;
  const start = { at: EVENING, timeZone: "Europe/Sofia", utcOffsetMinutes: 120 };
  expect(await addByHand(context, { minutes: 30, mode: "read", start })).toMatchObject({
    ok: true,
  });
  const [first, second] = (await readSessions(cells)).closed;
  expect([first, second].map((session) => session?.activeSeconds)).toContain(1800);
  for (const session of [first, second]) await removeByHand(context, session?.id ?? "");
  expect((await readSessions(cells)).closed).toEqual(own);
});
