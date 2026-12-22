import { describe, expect, it } from "vitest";
import type { InstalledPackage } from "./installed-packages.ts";
import { ACCEPTED_BUILD_ONLY, reviewLicences } from "./policy.ts";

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
    const review = reviewLicences([installed("tool", licence)], ACCEPTED_BUILD_ONLY);

    expect(review).toEqual({ accepted: [], refused: [] });
  });

  it.each([
    "GPL-3.0-only",
    "AGPL-3.0",
    "LGPL-3.0",
    "MPL-2.0",
    "BlueOak-1.0.0",
    "CC-BY-4.0",
    "Unknown",
    "",
    "(MIT OR GPL-3.0)",
  ])("refuses %j", (licence) => {
    const tool = installed("tool", licence);

    expect(reviewLicences([tool], ACCEPTED_BUILD_ONLY)).toEqual({ accepted: [], refused: [tool] });
  });

  it.each([
    installed("lightningcss", "MPL-2.0"),
    installed("lightningcss-linux-x64-gnu", "MPL-2.0", true),
    installed("lightningcss-darwin-arm64", "MPL-2.0", true),
    installed("lightningcss-win32-x64-msvc", "MPL-2.0", true),
    installed("lightningcss-freebsd-x64", "MPL-2.0", true),
    installed("lightningcss-android-arm64", "MPL-2.0", true),
    installed("minimatch", "BlueOak-1.0.0"),
    installed("@isaacs/nonrecursive-glob-match", "BlueOak-1.0.0"),
  ])("keeps $name with $licence as accepted", (tool) => {
    expect(reviewLicences([tool], ACCEPTED_BUILD_ONLY)).toEqual({ accepted: [tool], refused: [] });
  });

  it("accepts nothing by name when no exception counts", () => {
    const tool = installed("lightningcss", "MPL-2.0");

    expect(reviewLicences([tool], [])).toEqual({ accepted: [], refused: [tool] });
  });

  it.each([
    { name: "that changed its licence", tool: installed("lightningcss", "GPL-3.0-only") },
    {
      name: "that has the licence of another accepted one",
      tool: installed("minimatch", "MPL-2.0"),
    },
    {
      name: "that is named like a binary but runs everywhere",
      tool: installed("lightningcss-linux-x64-gnu", "MPL-2.0"),
    },
    {
      name: "whose name goes on with something else than a system",
      tool: installed("lightningcss-evil", "MPL-2.0", true),
    },
    {
      name: "whose name only begins with the name of a system",
      tool: installed("lightningcss-linuxevil", "MPL-2.0", true),
    },
    {
      name: "that lacks the dash after the tool's name",
      tool: installed("lightningcsslinux-x64-gnu", "MPL-2.0", true),
    },
    {
      name: "that has the name of a binary only inside its own",
      tool: installed("evil-lightningcss-linux-x64-gnu", "MPL-2.0", true),
    },
    {
      name: "named after a tool that brings no binaries",
      tool: installed("minimatch-linux-x64", "BlueOak-1.0.0", true),
    },
    {
      name: "that only begins like an accepted one",
      tool: installed("minimatch-evil", "BlueOak-1.0.0", true),
    },
  ])("refuses a package $name", ({ tool }) => {
    expect(reviewLicences([tool], ACCEPTED_BUILD_ONLY)).toEqual({ accepted: [], refused: [tool] });
  });
});
