// `pnpm android:notices`: fetches the libraries of Google that android/app/gradle.lockfile names, and writes the notices that lie
// in them into android/licences/google-libraries.txt. After a change of those libraries the build asks for it.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isOfGoogle, readLockfile } from "@app/app/android-libraries";
import { addressOf, joinNotices, type NoticeFiles } from "./notices.ts";

const ANDROID = join(import.meta.dirname, "../../android");
/** In bytes. The texts of one library are under one megabyte. */
const LARGEST_FILE = 16 * 1024 * 1024;

const libraries = readLockfile(readFileSync(join(ANDROID, "app/gradle.lockfile"), "utf8")).filter(
  isOfGoogle,
);
const folder = mkdtempSync(join(tmpdir(), "android-notices-"));
try {
  const files = await Promise.all(
    libraries.map(async (library, index) => {
      const notices = await fetchNotices(library, join(folder, `${String(index)}.zip`));
      return [library, notices] as const;
    }),
  );
  writeFileSync(join(ANDROID, "licences/google-libraries.txt"), joinNotices(new Map(files)));
} finally {
  rmSync(folder, { recursive: true });
}

/** Fetches one library, an archive, and takes the two files out of it. */
async function fetchNotices(library: string, path: string): Promise<NoticeFiles> {
  const answer = await fetch(addressOf(library));
  if (!answer.ok) throw new Error(`${addressOf(library)} answered ${String(answer.status)}`);
  writeFileSync(path, Buffer.from(await answer.arrayBuffer()));
  const take = (name: string): Buffer =>
    execFileSync("unzip", ["-p", path, name], { maxBuffer: LARGEST_FILE });
  return {
    texts: take("third_party_licenses.txt"),
    places: take("third_party_licenses.json").toString("utf8"),
  };
}
