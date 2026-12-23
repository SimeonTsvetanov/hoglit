// Only what ends before the build and before any request, because this file runs the real command. What each option does is
// proved in carry-out.test.ts.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("the command ends with a sentence on an option it does not know", () => {
  const command = fileURLToPath(new URL("main.ts", import.meta.url));
  const { status, stderr } = spawnSync(process.execPath, [command, "--chek"], { encoding: "utf8" });
  expect(status).toBe(1);
  expect(stderr).toContain('Publishing does not know "--chek": run `pnpm publish:app`');
  expect(stderr).not.toContain("    at ");
});
