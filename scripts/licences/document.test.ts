import { describe, expect, it } from "vitest";
import { renderDocument } from "./document.ts";
import type { InstalledPackage } from "./installed-packages.ts";

const alpha: InstalledPackage = {
  name: "alpha",
  version: "1.0.0",
  licence: "MIT",
  platformBound: false,
};
const beta: InstalledPackage = { ...alpha, name: "beta", licence: "ISC" };

describe("renderDocument", () => {
  it("lists package, version and licence, sorted by name", () => {
    expect(renderDocument([beta, alpha], [], [])).toContain(
      "| Package | Version | Licence |\n|---|---|---|\n| alpha | 1.0.0 | MIT |\n| beta | 1.0.0 | ISC |\n",
    );
  });

  it("gives the same text for the same packages in another order or listed twice", () => {
    expect(renderDocument([beta, alpha, beta], [], [])).toBe(renderDocument([alpha, beta], [], []));
  });

  it("sorts by character, not by language, so the order is the same on every computer", () => {
    const upperCase: InstalledPackage = { ...alpha, name: "Zeta" };
    const text = renderDocument([alpha, upperCase], [], []);

    expect(text.indexOf("| Zeta |")).toBeLessThan(text.indexOf("| alpha |"));
  });

  it("leaves out a package made for one platform, so the text is the same on every computer", () => {
    const binary: InstalledPackage = { ...alpha, name: "alpha-linux", platformBound: true };

    expect(renderDocument([alpha, binary], [], [])).toBe(renderDocument([alpha], [], []));
  });

  it("names the exceptions with their reason and the day they were accepted", () => {
    const exception = {
      packageName: "gamma",
      licence: "MPL-2.0",
      reason: "the build needs it",
      acceptedOn: "2026-12-22",
    };

    expect(renderDocument([alpha], [exception], [])).toContain(
      "| gamma | MPL-2.0 | the build needs it | 2026-12-22 |",
    );
  });

  it("lists the copied libraries by themselves, with their commit", () => {
    const copied: InstalledPackage = { ...alpha, name: "delta", version: "c0de" };

    expect(renderDocument([alpha], [], [copied])).toContain(
      "| Library | Commit | Licence |\n|---|---|---|\n| delta | c0de | MIT |\n",
    );
  });
});
