// The libraries that Gradle puts around the pages of the Android app, for the licence texts. No package.json names them: Gradle
// writes what is in the app into a file of its own, and stops when it no longer fits (android/app/build.gradle.kts).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ANDROID = join(import.meta.dirname, "../../android");

/** Whose libraries are under Apache-2.0, each looked up at its source. A library of anybody else stops the build. */
const APACHE_GROUPS =
  /^(?:androidx\.|org\.jetbrains|com\.google\.guava:|org\.jspecify:|org\.apache\.cordova:)/;

/** Google's own libraries for signing in, under the licence of the Android SDK. Each brings the notices of what is in it. */
const GOOGLE_GROUPS = /^com\.google\.android\.(?:gms|libraries\.identity\.googleid):/;

/** The folder of Capacitor: a package like any other, with its licence in it. */
export const CAPACITOR_FOLDER = join(ANDROID, "node_modules/@capacitor/android");

/** Returns the libraries that `gradle.lockfile` names, each as "group:name:version". */
export function readLockfile(lockfile: string): readonly string[] {
  return lockfile
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#") && !line.startsWith("empty="))
    .map((line) => line.slice(0, line.indexOf("=")));
}

/** Tells whether a library, "group:name:version", is one of Google's own. */
export function isOfGoogle(library: string): boolean {
  return GOOGLE_GROUPS.test(library);
}

/** The libraries that share a licence, so its text comes once. */
export interface AndroidLibraries {
  readonly title: string;
  readonly text: string;
}

/** The files that the description is made from. A test gives its own. */
export interface AndroidLibraryFiles {
  readonly lockfile: string;
  /** What `pnpm android:notices` has written. */
  readonly googleNotices: string;
}

/**
 * Describes the libraries, those of one licence together.
 *
 * @throws Error when one of them comes from somebody whose licence nobody has looked up yet, or when the notices of Google are
 * those of other versions.
 */
export function describeAndroidLibraries({
  lockfile = readFileSync(join(ANDROID, "app/gradle.lockfile"), "utf8"),
  googleNotices = readFileSync(join(ANDROID, "licences/google-libraries.txt"), "utf8"),
}: Partial<AndroidLibraryFiles> = {}): readonly AndroidLibraries[] {
  const all = readLockfile(lockfile);
  const ofGoogle = all.filter(isOfGoogle);
  const libraries = all.filter((library) => !isOfGoogle(library));
  const unknown = libraries.filter((library) => !APACHE_GROUPS.test(library));
  if (libraries.length === 0 || unknown.length > 0) {
    throw new Error(
      `android/app/gradle.lockfile names ${unknown.join(", ") || "no library"}, so the licence texts of the Android app would ` +
        "not be complete. Look up the licence of each new library and add its group to app/build/android-libraries.ts.",
    );
  }
  const text = readFileSync(join(ANDROID, "licences/Apache-2.0.txt"), "utf8").trim();
  return [
    {
      title: "AndroidX, Kotlin and the other libraries of the Android app: Apache-2.0",
      text: `${libraries.join("\n")}\n\n${text}`,
    },
    ...(ofGoogle.length === 0 ? [] : [describeGoogle(ofGoogle, googleNotices)]),
  ];
}

/** Describes Google's own libraries. The first line of their notices names those they are of. */
function describeGoogle(libraries: readonly string[], notices: string): AndroidLibraries {
  const end = notices.indexOf("\n");
  if (notices.slice(0, end) !== libraries.join(" ")) {
    throw new Error(
      "android/licences/google-libraries.txt has the notices of other versions than android/app/gradle.lockfile names: run " +
        "`pnpm android:notices`.",
    );
  }
  return {
    title: "Sign in with Google: Android Software Development Kit License",
    text: `${libraries.join("\n")}\n\nhttps://developer.android.com/studio/terms.html\n\nWhat these libraries contain:\n${notices.slice(end).trimEnd()}`,
  };
}
