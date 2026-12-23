// Turns what the screen checks find into a red test with a picture.
import { writeFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { expect, test } from "../support/test.ts";
import { takePicture } from "../support/windows.ts";
import type { ScreenCheck } from "./screen-checks.ts";

/** Runs all of the checks, also after one that found something. `state` says in the report how the screen stood. */
export async function runChecks(
  checks: Readonly<Record<string, ScreenCheck>>,
  screen: Locator,
  state: string,
): Promise<void> {
  // Before the checks, because `keyboard` closes the screen.
  const picture = await takePicture(screen.page());
  for (const [name, check] of Object.entries(checks)) {
    const faults = await check(screen);
    if (faults.length > 0) {
      // As a file, because the report in the terminal names only what has a path.
      const path = test.info().outputPath(`${name}, ${state}.png`);
      await writeFile(path, picture);
      await test.info().attach(name, { path, contentType: "image/png" });
    }
    expect.soft(faults, `${name}, ${state}`).toEqual([]);
  }
}
