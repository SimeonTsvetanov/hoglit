import { describe, expect, it } from "vitest";
import { describeAndroidLibraries } from "../build/android-libraries.ts";

const HEAD = "# This is a Gradle generated file for dependency locking.\n";

describe("the libraries of the Android app", () => {
  it("are all named, with one text of their licence", () => {
    const { title, text } = describeAndroidLibraries(
      `${HEAD}androidx.core:core:1.19.0=releaseRuntimeClasspath\norg.jetbrains.kotlin:kotlin-stdlib:2.4.0=releaseRuntimeClasspath\nempty=\n`,
    );
    expect(title).toMatch(/Apache-2\.0$/);
    expect(text).toMatch(
      /^androidx\.core:core:1\.19\.0\norg\.jetbrains\.kotlin:kotlin-stdlib:2\.4\.0\n\n *Apache License/,
    );
    expect(text).toContain("END OF TERMS AND CONDITIONS");
  });

  it("stop the build when nobody has looked up a licence, or when Gradle names none", () => {
    expect(() =>
      describeAndroidLibraries(`${HEAD}com.example:pen:1.0=releaseRuntimeClasspath\n`),
    ).toThrow(/names com\.example:pen:1\.0/);
    expect(() => describeAndroidLibraries(`${HEAD}empty=releaseRuntimeClasspath\n`)).toThrow(
      /no library/,
    );
  });

  it("are known, all that are in the app today", () => {
    expect(describeAndroidLibraries().text).toMatch(/^androidx\./m);
  });
});
