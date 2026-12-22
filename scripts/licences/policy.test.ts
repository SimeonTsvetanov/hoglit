import { describe, expect, it } from "vitest";
import type { InstalledPackage } from "./installed-packages.ts";
import { reviewLicences } from "./policy.ts";

function installed(name: string, licence: string, platformBound = false): InstalledPackage {
  return { name, version: "1.0.0", licence, platformBound };
}

describe("reviewLicences", () => {
  it.each([
    "MIT",
    "Apache-2.0",
    "BSD-2-Clause",
    "BSD-3-Clause",
    "ISC",
    "0BSD",
    "Unlicense",
    "CC0-1.0",
    "OFL-1.1",
  ])("allows %s", (licence) => {
    expect(reviewLicences([installed("tool", licence)])).toEqual({ accepted: [], refused: [] });
  });

  it.each(["GPL-3.0-only", "AGPL-3.0", "LGPL-3.0", "MPL-2.0", "Unknown", "", "(MIT OR GPL-3.0)"])(
    "refuses %j",
    (licence) => {
      const tool = installed("tool", licence);

      expect(reviewLicences([tool])).toEqual({ accepted: [], refused: [tool] });
    },
  );

  it.each([
    { name: "a package Moni was asked about", tool: installed("lightningcss", "MPL-2.0") },
    {
      name: "the binary that comes with it",
      tool: installed("lightningcss-linux-x64-gnu", "MPL-2.0", true),
    },
  ])("keeps $name as accepted", ({ tool }) => {
    expect(reviewLicences([tool])).toEqual({ accepted: [tool], refused: [] });
  });

  it.each([
    { name: "that changed its licence", tool: installed("lightningcss", "GPL-3.0-only") },
    {
      name: "that has the licence of another accepted one",
      tool: installed("minimatch", "MPL-2.0"),
    },
    {
      name: "that is named like a binary but is none",
      tool: installed("lightningcss-plugin", "MPL-2.0"),
    },
  ])("refuses a package $name", ({ tool }) => {
    expect(reviewLicences([tool])).toEqual({ accepted: [], refused: [tool] });
  });
});
