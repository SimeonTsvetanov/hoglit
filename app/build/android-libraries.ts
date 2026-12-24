// The libraries that Gradle puts around the pages of the Android app, for the licence texts. No package.json names them: Gradle
// writes what is in the app into a file of its own, and stops when it no longer fits (android/app/build.gradle.kts).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ANDROID = join(import.meta.dirname, "../../android");

/** Whose libraries are under Apache-2.0, each looked up at its source. A library of anybody else stops the build. */
const APACHE_GROUPS =
  /^(?:androidx\.|org\.jetbrains|com\.google\.guava:|org\.jspecify:|org\.apache\.cordova:)/;

/** The folder of Capacitor: a package like any other, with its licence in it. */
export const CAPACITOR_FOLDER = join(ANDROID, "node_modules/@capacitor/android");

/** Returns the libraries that `gradle.lockfile` names, each as "group:name:version". */
export function readLockfile(lockfile: string): readonly string[] {
  return lockfile
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#") && !line.startsWith("empty="))
    .map((line) => line.slice(0, line.indexOf("=")));
}

/** One licence for all of them, so its text comes once. */
export interface AndroidLibraries {
  readonly title: string;
  readonly text: string;
}

/**
 * Describes the libraries.
 *
 * @throws Error when one of them comes from somebody whose licence nobody has looked up yet.
 */
export function describeAndroidLibraries(
  lockfile = readFileSync(join(ANDROID, "app/gradle.lockfile"), "utf8"),
): AndroidLibraries {
  const libraries = readLockfile(lockfile);
  const unknown = libraries.filter((library) => !APACHE_GROUPS.test(library));
  if (libraries.length === 0 || unknown.length > 0) {
    throw new Error(
      `android/app/gradle.lockfile names ${unknown.join(", ") || "no library"}, so the licence texts of the Android app would ` +
        "not be complete. Look up the licence of each new library and add its group to app/build/android-libraries.ts.",
    );
  }
  const text = readFileSync(join(ANDROID, "licences/Apache-2.0.txt"), "utf8").trim();
  return {
    title: "AndroidX, Kotlin and the other libraries of the Android app: Apache-2.0",
    text: `${libraries.join("\n")}\n\n${text}`,
  };
}
