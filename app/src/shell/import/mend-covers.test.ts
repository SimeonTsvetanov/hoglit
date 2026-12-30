// The covers of a device that has lost its files, but not its records.
import { storedFilesPort } from "@app/platform/storage";
import { beforeEach, expect, it, vi } from "vitest";
import { createMendingFiles, importBooks } from "./index.ts";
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

/** Begins to mend the files of an app. */
function mendIn({ context }: Awaited<ReturnType<typeof lose>>) {
  const mending = createMendingFiles(context.bodyOf(storedFilesPort));
  mending.begin(context);
  return mending.files;
}

it("reads a lost cover from its book again when it is wanted", async () => {
  const [book, cover] = [await fingerprintOf(SEA), await fingerprintOf(giveText("", PICTURE))];
  const app = await lose(cover);
  const before = await app.look();
  expect(before.bytes).toEqual([book]);
  const files = mendIn(app);
  const answers = await Promise.all([files.open(cover), files.open(cover)]);
  expect(answers).toMatchObject([
    { ok: true, value: { size: PICTURE.length } },
    { ok: true, value: { size: PICTURE.length } },
  ]);
  expect(await app.look()).toEqual({ ...before, bytes: [book, cover] });
});

it.each([
  ["whose book is gone too", true],
  ["before it was let begin", false],
])("says that a cover is gone %s", async (_, hasBegun) => {
  const [book, cover] = [await fingerprintOf(SEA), await fingerprintOf(giveText("", PICTURE))];
  const app = await lose(cover, ...(hasBegun ? [book] : []));
  const files = hasBegun
    ? mendIn(app)
    : createMendingFiles(app.context.bodyOf(storedFilesPort)).files;
  expect(await files.open(cover)).toEqual({ ok: true, value: undefined });
  expect((await app.look()).bytes).toEqual(hasBegun ? [] : [book]);
});
