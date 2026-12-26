import { describe, expect, it } from "vitest";
import { describeAndroidLibraries } from "../build/android-libraries.ts";

const HEAD = "# This is a Gradle generated file for dependency locking.\n";

const NOTHING = { title: "", text: "" };

describe("the libraries of the Android app", () => {
  it("are all named, with one text of their licence", () => {
    const [{ title, text } = NOTHING] = describeAndroidLibraries({
      lockfile: `${HEAD}androidx.core:core:1.19.0=releaseRuntimeClasspath\norg.jetbrains.kotlin:kotlin-stdlib:2.4.0=releaseRuntimeClasspath\nempty=\n`,
    });
    expect(title).toMatch(/Apache-2\.0$/);
    expect(text).toMatch(
      /^androidx\.core:core:1\.19\.0\norg\.jetbrains\.kotlin:kotlin-stdlib:2\.4\.0\n\n *Apache License/,
    );
    expect(text).toContain("END OF TERMS AND CONDITIONS");
  });

  it("stop the build when nobody has looked up a licence, or when Gradle names none", () => {
    expect(() =>
      describeAndroidLibraries({
        lockfile: `${HEAD}com.example:pen:1.0=releaseRuntimeClasspath\n`,
      }),
    ).toThrow(/names com\.example:pen:1\.0/);
    expect(() =>
      describeAndroidLibraries({ lockfile: `${HEAD}empty=releaseRuntimeClasspath\n` }),
    ).toThrow(/no library/);
  });

  it("of Google bring their notices, which have to be those of the same versions", () => {
    const lockfile = `${HEAD}androidx.core:core:1.19.0=a\ncom.google.android.gms:pen:2.0=a\n`;
    const [, ofGoogle = NOTHING] = describeAndroidLibraries({
      lockfile,
      googleNotices: "com.google.android.gms:pen:2.0\n\nInk: made up\n",
    });
    expect(ofGoogle.title).toContain("Android Software Development Kit License");
    expect(ofGoogle.text).toMatch(/^com\.google\.android\.gms:pen:2\.0\n/);
    expect(ofGoogle.text).toMatch(/Ink: made up$/);
    expect(() =>
      describeAndroidLibraries({
        lockfile,
        googleNotices: "com.google.android.gms:pen:1.0\n\nInk",
      }),
    ).toThrow(/pnpm android:notices/);
  });

  it("are known, all that are in the app today", () => {
    const [apache, ofGoogle] = describeAndroidLibraries();
    expect(apache?.text).toMatch(/^androidx\./m);
    expect(ofGoogle?.text).toMatch(/^com\.google\.android\./m);
  });
});
