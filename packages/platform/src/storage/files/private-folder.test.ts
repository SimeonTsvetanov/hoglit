// The private folder where a browser has none, for which Node stands. Where there is one, the kit tries it: see
// tests/e2e/pages/storage.
import { describe, expect, it } from "vitest";
import { createPrivateFolder } from "./private-folder.ts";
import { sourceOf } from "./test/made-up-files.ts";

const FINGERPRINT = "0".repeat(64);

describe("the private folder in a browser that has none", () => {
  const files = createPrivateFolder();

  it.each([
    ["keep", () => files.keep(sourceOf(new Uint8Array(1)))],
    ["open", () => files.open(FINGERPRINT)],
    ["remove", () => files.remove(FINGERPRINT)],
    ["list", () => files.list()],
    ["removeUnfinished", () => files.removeUnfinished()],
    ["countBytes", () => files.countBytes()],
  ])("answers STORAGE_BLOCKED to %s", async (_, call) => {
    expect(await call()).toMatchObject({ ok: false, error: { code: "STORAGE_BLOCKED" } });
  });

  it("has no promise to keep anything, and gets none", async () => {
    expect(await files.isPersistent()).toBe(false);
    expect(await files.askToPersist()).toBe(false);
  });
});
