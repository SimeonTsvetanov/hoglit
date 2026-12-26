// The parts that come after the first screen: when they are asked for, and what happens when one does not come.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { importBooks } from "./index.ts";
import { endDuring, startAgain } from "./test/ended-app.ts";
import { createDevice, startOn } from "./test/made-up-app.ts";
import { giveTale } from "./test/made-up-tales.ts";

const FILES = [
  giveTale("sea.tale", { title: "The sea" }),
  giveTale("land.tale", { title: "The land" }),
];

/** Stands for a missing connection: the part does not load. */
const doNotLoad = (): never => {
  throw new Error("No connection");
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  vi.doUnmock("./import-in-turn.ts");
  vi.doUnmock("./left-arrivals.ts");
});

it("an import without its part refuses every file, writes nothing and holds nobody up", async () => {
  vi.doMock("./import-in-turn.ts", doNotLoad);
  const { context, calls } = startOn(createDevice());
  const notLoaded = {
    outcome: "refused",
    error: { code: "ENGINE_NOT_LOADED", cause: expect.any(Error) as Error },
  };
  expect(await importBooks(context, FILES)).toEqual([
    { name: "sea.tale", ...notLoaded },
    { name: "land.tale", ...notLoaded },
  ]);
  expect(calls).toEqual([]);

  vi.doUnmock("./import-in-turn.ts");
  expect(await importBooks(context, FILES)).toMatchObject([
    { outcome: "added" },
    { outcome: "added" },
  ]);
});

it("a start that finds nothing on its way does not ask for the part that finishes books", async () => {
  vi.doMock("./left-arrivals.ts", doNotLoad);
  // A failed load would write to the console, and a test may not.
  expect((await startAgain(createDevice())).told).toEqual([]);
});

it("a start without the part that finishes books leaves them for the next one", async () => {
  const device = await endDuring(3); // the arrival, the bytes and the fingerprint are written
  vi.doMock("./left-arrivals.ts", doNotLoad);
  const complain = vi.spyOn(console, "error").mockReturnValue(undefined);
  const { look, told } = await startAgain(device);
  expect(told).toEqual([]);
  expect(complain).toHaveBeenCalledOnce();
  expect((await look()).arrivals).toHaveLength(1);

  vi.doUnmock("./left-arrivals.ts");
  expect((await (await startAgain(device)).look()).books).toMatchObject([{ title: "The sea" }]);
});
