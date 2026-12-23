import { describe, expect, it } from "vitest";
import { renderDocument } from "./document.ts";
import type { InstalledPackage } from "./installed-packages.ts";
import { checkInstalled, checkShipped, describeAccepted, type Outcome } from "./outcome.ts";
import { ACCEPTED_BUILD_ONLY } from "./policy.ts";

const allowed: InstalledPackage = {
  name: "alpha",
  version: "1.0.0",
  licence: "MIT",
  platformBound: false,
};
const refused: InstalledPackage = { ...allowed, name: "beta", licence: "GPL-3.0" };
const exception: InstalledPackage = { ...allowed, name: "minimatch", licence: "BlueOak-1.0.0" };

const UP_TO_DATE = renderDocument([allowed], ACCEPTED_BUILD_ONLY, []);

/** Returns the message of a failure; any other outcome shows up as its kind in the failed test. */
function failureOf(outcome: Outcome): string {
  return outcome.kind === "fail" ? outcome.message : `no failure but "${outcome.kind}"`;
}

describe("checkInstalled", () => {
  it("is content when every licence is allowed and the document is up to date", () => {
    const outcome = checkInstalled({
      packages: [allowed],
      copied: [],
      mode: "check",
      currentText: UP_TO_DATE,
    });

    expect(outcome).toEqual({ kind: "ok" });
  });

  it.each([
    { name: "missing", currentText: undefined },
    { name: "another one", currentText: "old" },
  ])(
    "fails when the document is $name and names the command that repairs it",
    ({ currentText }) => {
      expect(
        failureOf(checkInstalled({ packages: [allowed], copied: [], mode: "check", currentText })),
      ).toContain("pnpm licences:write");
    },
  );

  it("writes the document with the exceptions in it", () => {
    const outcome = checkInstalled({
      packages: [allowed],
      copied: [],
      mode: "write",
      currentText: undefined,
    });

    expect(outcome).toEqual({ kind: "write", text: UP_TO_DATE });
  });

  it.each(["check", "write"] as const)("names a refused package in the mode %s", (mode) => {
    const packages = [allowed, refused];

    expect(
      failureOf(checkInstalled({ packages, copied: [], mode, currentText: UP_TO_DATE })),
    ).toContain("beta 1.0.0: GPL-3.0");
  });

  it("judges a copied library like a package, and lists it", () => {
    const check = { packages: [allowed], mode: "write", currentText: undefined } as const;

    expect(failureOf(checkInstalled({ ...check, copied: [refused] }))).toContain(
      "beta 1.0.0: GPL-3.0",
    );
    expect(checkInstalled({ ...check, copied: [allowed] })).toEqual({
      kind: "write",
      text: renderDocument([allowed], ACCEPTED_BUILD_ONLY, [allowed]),
    });
  });

  it.each(["check", "write"] as const)("does not believe an empty list in the mode %s", (mode) => {
    expect(
      failureOf(checkInstalled({ packages: [], copied: [], mode, currentText: undefined })),
    ).toContain("pnpm install");
  });
});

describe("checkShipped", () => {
  it.each([
    { name: "nothing ships", packages: [] },
    { name: "only allowed licences ship", packages: [allowed] },
  ])("is content when $name", ({ packages }) => {
    expect(checkShipped(packages)).toEqual({ kind: "ok" });
  });

  it("refuses a package that was accepted for building only", () => {
    expect(failureOf(checkShipped([allowed, exception]))).toContain(
      "minimatch 1.0.0: BlueOak-1.0.0",
    );
  });
});

describe("describeAccepted", () => {
  it("names the installed exceptions and nothing else", () => {
    expect(describeAccepted([allowed, exception, refused])).toBe(
      "Note: accepted by name, build only:\n  minimatch 1.0.0: BlueOak-1.0.0",
    );
  });

  it("says nothing when there are none", () => {
    expect(describeAccepted([allowed])).toBe("");
  });
});
