// Which places are written, and when the reader hears that one was not. The storage of these tests answers when it is told.
import type { Failure } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { PLACE } from "@app/core/locator";
import { describe, expect, it } from "vitest";
import { createPlaceKeeper } from "./keep-place.ts";
import { pageStart, startWindow } from "./test/made-up-reader.ts";

/** Opens the book at page 0, on a disk that can be full. */
async function openKeeper() {
  const disk = { isFull: false };
  const refusals: { readonly answer: () => void }[] = [];
  const { bookId, context, storage } = await startWindow({
    disturb: ({ change }) => ({
      change: (kind, id, next) =>
        disk.isFull
          ? new Promise((resolve) => {
              refusals.push({
                answer: () => {
                  resolve({ ok: false, error: { code: "STORAGE_FULL" } });
                },
              });
            })
          : change(kind, id, next),
    }),
  });
  const told: (Failure["code"] | undefined)[] = [];
  const keep = createPlaceKeeper(context, {
    editionId: bookId,
    from: pageStart(0),
    onKept: (failure) => told.push(failure?.code),
  });
  return {
    disk,
    told,
    keep: (page: number) => keep(pageStart(page)),
    /** Answers the writings that have come to the full disk. */
    refuse: () => {
      for (const { answer } of refusals.splice(0)) answer();
    },
    keptPage: async () => {
      const place = valueOf(await storage.read(PLACE, bookId));
      return place && place.locator.charactersBefore / 100;
    },
  };
}

describe("a place that the storage has refused", () => {
  it("is written when the reader comes back to it, also after a second refusal", async () => {
    const { disk, keep, refuse, keptPage } = await openKeeper();
    disk.isFull = true;
    const refused = [keep(1), keep(2)];
    refuse();
    await Promise.all(refused);
    disk.isFull = false;
    await keep(1);
    expect(await keptPage()).toBe(1);
  });

  it("is spoken of no more when the reader is back at the kept one", async () => {
    const { disk, told, keep, refuse } = await openKeeper();
    await keep(1);
    disk.isFull = true;
    const refused = keep(2);
    refuse();
    await refused;
    await keep(1);
    await keep(1);
    expect(told).toEqual([undefined, "STORAGE_FULL", undefined]);
  });

  it("does not make the keeper forget a newer one that is on its way", async () => {
    const { disk, keep, refuse, keptPage } = await openKeeper();
    disk.isFull = true;
    const refused = keep(1);
    disk.isFull = false;
    const written = keep(2);
    refuse();
    await refused;
    await keep(0);
    await written;
    expect(await keptPage()).toBe(0);
  });
});
