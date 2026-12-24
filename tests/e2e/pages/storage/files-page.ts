// The part of the test page that keeps files in the private folder. The specs beside it call the functions below inside the
// browser, through `window.storedFilesPage`.
import type { BookFile, ErrorCode } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { STORED_FILES_KIT } from "@app/platform/storage/kit";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import {
  FOUR_MB,
  madeUpBytes,
  sha256Of,
} from "../../../../packages/platform/src/storage/files/test/made-up-files.ts";
import { createPrivateFolderBench } from "../../../../packages/platform/src/storage/files/test/private-folder-bench.ts";

/** The one body of this page, open as long as the page is. */
const files = createPrivateFolder();

/** Opens a body that says it has removed a file, and did not. */
const openBrokenBody: typeof createPrivateFolder = (options) => ({
  ...createPrivateFolder(options),
  remove: () => Promise.resolve({ ok: true, value: undefined }),
});

/** Runs one promise of the kit, and rejects when the body breaks it. The private folder has to be empty. */
async function runPromise(promise: string, body: "real" | "broken"): Promise<void> {
  const check = STORED_FILES_KIT.find((candidate) => candidate.promise === promise);
  if (check === undefined) {
    throw new Error(
      `The kit has no promise "${promise}". Copy its sentence from STORED_FILES_KIT.`,
    );
  }
  await check.run(createPrivateFolderBench(body === "broken" ? openBrokenBody : undefined));
}

/** Makes a file of any size that never lies in memory whole: each piece is made when it is asked for. */
function madeUpSource(size: number): BookFile {
  return {
    size,
    read: (from, to) =>
      Promise.resolve({ ok: true, value: madeUpBytes(to - from, from / FOUR_MB) }),
  };
}

/** Keeps a made-up file. Returns its fingerprint, or the code when the reader would be told of a failure. */
async function keep(size: number): Promise<string> {
  const kept = await files.keep(madeUpSource(size));
  return kept.ok ? kept.value.fingerprint : kept.error.code;
}

/** Begins to keep a file whose second piece never comes. Ends when the first one is written. */
function keepForEver(): Promise<void> {
  return new Promise((resolve) => {
    void files.keep({
      size: 2 * FOUR_MB,
      read: (from, to) => {
        if (from === 0) return madeUpSource(2 * FOUR_MB).read(from, to);
        resolve();
        return new Promise(() => undefined);
      },
    });
  });
}

/** Reads the last bytes of a stored file. `readings` are the sizes of all that was read from the disk for them. */
async function readEnd(fingerprint: string, length: number) {
  const readings: number[] = [];
  const read = Reflect.get(Blob.prototype, "arrayBuffer");
  Blob.prototype.arrayBuffer = function (this: Blob) {
    readings.push(this.size);
    return read.call(this);
  };
  const file = valueOf(await files.open(fingerprint));
  if (file === undefined) return "nothing";
  const end = valueOf(await file.read(file.size - length, file.size));
  return { size: file.size, end: await sha256Of(end), readings };
}

/** Counts files and bytes. Each is a code when the reader would be told of a failure. */
async function count() {
  const [listed, bytes] = [await files.list(), await files.countBytes()];
  return {
    files: listed.ok ? listed.value.length : listed.error.code,
    bytes: bytes.ok ? bytes.value : bytes.error.code,
  };
}

/** Removes leftovers. Returns the code when the reader would be told of a failure. */
async function removeUnfinished(): Promise<"done" | ErrorCode> {
  const removed = await files.removeUnfinished();
  return removed.ok ? "done" : removed.error.code;
}

const storedFilesPage = { runPromise, keep, keepForEver, readEnd, count, removeUnfinished };

declare global {
  interface Window {
    /** What a spec may call inside the browser about files. */
    storedFilesPage: typeof storedFilesPage;
  }
}

window.storedFilesPage = storedFilesPage;
