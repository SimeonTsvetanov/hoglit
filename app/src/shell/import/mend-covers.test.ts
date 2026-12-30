// The covers of a device that has lost its files, but not its records.
import { beforeEach, expect, it, vi } from "vitest";
import { importBooks, mendCovers } from "./index.ts";
import { createDevice, startOn } from "./test/made-up-app.ts";
import { fingerprintOf, giveText } from "./test/made-up-tales.ts";
import { PICTURE, SEA } from "./test/the-sea.ts";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

/** Puts a book on the shelf and lets the files with these fingerprints go. */
async function lose(...lost: readonly string[]) {
  const device = createDevice();
  const app = startOn(device);
  await importBooks(app.context, [SEA]);
  for (const path of [...device.disk.files.keys()]) {
    if (lost.some((fingerprint) => path.includes(fingerprint))) device.disk.files.delete(path);
  }
  return app;
}

it("reads a lost cover from its book again", async () => {
  const [book, cover] = [await fingerprintOf(SEA), await fingerprintOf(giveText("", PICTURE))];
  const app = await lose(cover);
  expect((await app.look()).bytes).toEqual([book]);
  const before = await app.look();
  await mendCovers(app.context);
  expect(await app.look()).toEqual({ ...before, bytes: [book, cover] });
});

it("leaves a book alone whose file is gone too", async () => {
  const [book, cover] = [await fingerprintOf(SEA), await fingerprintOf(giveText("", PICTURE))];
  const app = await lose(book, cover);
  await mendCovers(app.context);
  expect((await app.look()).bytes).toEqual([]);
});
