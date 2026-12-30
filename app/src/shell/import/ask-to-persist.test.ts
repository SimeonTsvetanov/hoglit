// How often the browser is asked to keep the data. In Firefox every question is one that the reader has to answer.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importBooks } from "./index.ts";
import { createDevice, type Device, startOn, type Watch } from "./test/made-up-app.ts";
import { giveTale, giveText } from "./test/made-up-tales.ts";

let isInstalled = false;

beforeEach(() => {
  isInstalled = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isInstalled && query === "(display-mode: standalone), (display-mode: fullscreen)",
  }));
});

const tales = (...titles: readonly string[]) =>
  titles.map((title) => giveTale(`${title}.tale`, { title }));

/** Imports files in an app that was just started. Returns how often the browser was asked for its promise. */
async function countQuestions(
  device: Device,
  files = tales("The sea"),
  watch?: Watch,
): Promise<number> {
  const { context, calls } = startOn(device, watch);
  await importBooks(context, files);
  // The question comes after the answers, so everything that is under way has to end first.
  await new Promise((resolve) => setTimeout(resolve, 20));
  return calls.filter((call) => call === "ask to persist").length;
}

describe("the question whether the browser keeps the data", () => {
  it("is asked once for an import of twenty files, and never again in a tab", async () => {
    const device = createDevice();
    const twenty = tales(...Array.from({ length: 20 }, (_, index) => `Tale ${String(index)}`));
    expect(await countQuestions(device, twenty)).toBe(1);
    expect(await countQuestions(device, tales("One more"))).toBe(0);
  });

  it("is asked once more in the installed app when the answer was no", async () => {
    const device = createDevice();
    expect(await countQuestions(device)).toBe(1);
    isInstalled = true;
    expect(await countQuestions(device, tales("The land"))).toBe(1);
    expect(await countQuestions(device, tales("The sky"))).toBe(0);
    isInstalled = false;
    expect(await countQuestions(device, tales("The wind"))).toBe(0);
    // The question in the app still counts after an import in a tab.
    isInstalled = true;
    expect(await countQuestions(device, tales("The rain"))).toBe(0);
  });

  it("is not asked again when the answer was yes", async () => {
    const device = createDevice();
    device.disk.grantsPersistence = true;
    expect(await countQuestions(device)).toBe(1);
    expect(device.disk.isPersistent).toBe(true);
    isInstalled = true;
    expect(await countQuestions(device, tales("The land"))).toBe(0);
  });

  it("is not asked when nothing was added", async () => {
    const device = createDevice();
    expect(await countQuestions(device, [giveText("letter.txt", "Dear reader")])).toBe(0);
    expect(await countQuestions(device)).toBe(1);
    isInstalled = true;
    expect(await countQuestions(device)).toBe(0); // the same book again
  });

  it("is asked also when the import was stopped or broke off after a book was added", async () => {
    let editions = 0;
    const breakAtSecond: Watch = (call, run) => {
      editions += call === "change edition" ? 1 : 0;
      return call === "change edition" && editions > 1
        ? Promise.reject(new Error("Our mistake."))
        : run();
    };
    const broke = startOn(createDevice(), breakAtSecond);
    await expect(importBooks(broke.context, tales("The sea", "The land"))).rejects.toThrow();
    const stop = new AbortController();
    const stopped = startOn(createDevice());
    await importBooks(stopped.context, tales("The sea", "The land"), {
      onProgress: ({ number }) => {
        if (number === 2) stop.abort();
      },
      signal: stop.signal,
    });
    await vi.waitFor(() => {
      expect(broke.calls).toContain("ask to persist");
      expect(stopped.calls).toContain("ask to persist");
    });
  });

  it("is not asked when nobody could remember it", async () => {
    const refuseToRemember: Watch = (call, run) =>
      call === "change persistenceRequest"
        ? (Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } }) as never)
        : run();
    expect(await countQuestions(createDevice(), undefined, refuseToRemember)).toBe(0);
  });

  it("does not hold up the answers while the reader thinks about it", async () => {
    const neverAnswer: Watch = (call, run) =>
      call === "ask to persist" ? new Promise(() => undefined) : run();
    const { context } = startOn(createDevice(), neverAnswer);
    expect(await importBooks(context, tales("The sea"))).toMatchObject([{ outcome: "added" }]);
    expect(await importBooks(context, tales("The land"))).toMatchObject([{ outcome: "added" }]);
  });
});
