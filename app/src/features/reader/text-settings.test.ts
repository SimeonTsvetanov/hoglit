import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { READING_SETTINGS } from "@app/core/library";
import { expect, it } from "vitest";
import { startWindow } from "./test/made-up-reader.ts";
import { openTextSettings, type TextSettings } from "./text-settings.ts";

/** Opens a book as the reading screen does. */
async function openAsReader(context: ModuleContext, bookId: string): Promise<TextSettings> {
  const settings = openTextSettings(context, bookId);
  await settings.ready;
  await settings.keepForBook();
  return settings;
}

it("a book keeps its letters while another one changes, also after a restart, and the page colour goes with the reader", async () => {
  const { context, cells } = await startWindow();
  const first = await openAsReader(context, "first");
  valueOf(await first.choose({ size: 24, lineSpacing: 2 }));
  first.end();
  const second = await openAsReader(context, "second");
  expect(second.current()).toEqual({ size: 24, lineSpacing: 2 }); // a new book begins with what was chosen last
  valueOf(await second.choose({ size: 14, usesPublisherStyle: false, pageColour: "night" }));
  second.end();

  const { context: afterRestart } = await startWindow({ cells });
  const again = await openAsReader(afterRestart, "first");
  expect(again.current()).toEqual({ size: 24, lineSpacing: 2, pageColour: "night" });
  again.end();
});

it("a book that was opened before anything was chosen keeps the usual letters", async () => {
  const { context } = await startWindow();
  (await openAsReader(context, "first")).end();
  const second = await openAsReader(context, "second");
  valueOf(await second.choose({ size: 34 }));
  second.end();
  const first = await openAsReader(context, "first");
  expect(first.current()).toEqual({});
  first.end();
});

it("a choice in the sheet reaches the pages at once, and none after they are closed", async () => {
  const { context } = await startWindow();
  const pages = await openAsReader(context, "first");
  const sheet = openTextSettings(context, "first");
  await sheet.ready;
  const chosen = sheet.choose({ size: 28 });
  expect(pages.current()).toEqual({ size: 28 });
  await chosen;
  pages.end();
  await sheet.choose({ size: 34 });
  expect(pages.current()).toEqual({ size: 28 });
  sheet.end();
});

it("settings that cannot be read or kept change nothing for this reading, and the failure is told", async () => {
  const failure = { ok: false, error: { code: "STORAGE_FULL" } } as const;
  const { context, storage } = await startWindow({
    disturb: () => ({ change: () => Promise.resolve(failure) }),
  });
  const settings = await openAsReader(context, "first");
  expect(await settings.choose({ size: 28 })).toEqual(failure);
  expect(settings.current()).toEqual({ size: 28 });
  expect(valueOf(await storage.read(READING_SETTINGS, "first"))).toBeUndefined();
  settings.end();
});
