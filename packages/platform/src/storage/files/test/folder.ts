// What a body promises about the files that lie on the device: removing them, leftovers, names, and the browser's own promise.
import { type BookFile, INTERNAL_ID } from "@app/core/contracts";
import { assertEqual, valueOf } from "@app/core/contracts/kit";
import { filesCheck, type StoredFilesCheck } from "./bench.ts";
import { FOUR_MB, madeUpBytes, sha256Of, sourceOf } from "./made-up-files.ts";

/** Makes a source that stops before its second piece. `arrived` ends when the copy has come so far; `goOn` lets it go on. */
function pausingSource() {
  const { promise: arrived, resolve: arrive } = Promise.withResolvers<undefined>();
  const { promise: goingOn, resolve: goOn } = Promise.withResolvers<undefined>();
  const bytes = madeUpBytes(FOUR_MB + 5);
  const source: BookFile = {
    size: bytes.length,
    read: async (from, to) => {
      if (from > 0) {
        arrive(undefined);
        await goingOn;
      }
      return sourceOf(bytes).read(from, to);
    },
  };
  return { source, arrived, goOn };
}

/** Everything but the copying itself. */
export const FOLDER_CHECKS: readonly StoredFilesCheck[] = [
  filesCheck("has nothing at first, and says so", async ({ open }) => {
    const files = open();
    const fingerprint = await sha256Of(madeUpBytes(1));
    assertEqual(valueOf(await files.list()), [], "The list");
    assertEqual(valueOf(await files.countBytes()), 0, "The space used");
    assertEqual(valueOf(await files.open(fingerprint)), undefined, "A file that nobody kept");
    valueOf(await files.remove(fingerprint), "to remove a file that is not there");
    valueOf(await files.removeUnfinished(), "to remove leftovers when there are none");
  }),
  filesCheck("removes a file, frees its space and touches no other", async ({ open }) => {
    const files = open();
    const { fingerprint } = valueOf(await files.keep(sourceOf(madeUpBytes(1000))));
    const other = valueOf(await files.keep(sourceOf(madeUpBytes(500, 2))));
    valueOf(await files.remove(fingerprint));
    assertEqual(valueOf(await files.open(fingerprint)), undefined, "The removed file");
    assertEqual(valueOf(await files.list()), [other], "The list");
    assertEqual(valueOf(await files.countBytes()), 500, "The space used");
    // Again, because a list that is cleared by hand twice is no mistake.
    valueOf(await files.remove(fingerprint), "to remove the file once more");
    valueOf(await files.keep(sourceOf(madeUpBytes(1000))), "to keep the same file again");
    assertEqual(valueOf(await files.countBytes()), 1500, "The space used in the end");
  }),
  filesCheck(
    "counts what an interrupted copy left behind, does not list it, and removes it",
    async ({ open, leaveUnfinished }) => {
      const files = open();
      const kept = valueOf(await files.keep(sourceOf(madeUpBytes(1000))));
      await leaveUnfinished(madeUpBytes(300, 2));
      assertEqual(valueOf(await files.list()), [kept], "The list");
      assertEqual(valueOf(await files.countBytes()), 1300, "The space used");
      valueOf(await files.removeUnfinished());
      assertEqual(valueOf(await files.countBytes()), 1000, "The space used after the cleaning");
      assertEqual(valueOf(await files.list()), [kept], "The list after the cleaning");
    },
  ),
  filesCheck("takes no copy that is under way for a leftover", async ({ open }) => {
    const { source, arrived, goOn } = pausingSource();
    const keeping = open().keep(source);
    await arrived;
    // Another window, which knows nothing of the first one.
    const other = open();
    valueOf(await other.removeUnfinished());
    goOn(undefined);
    const kept = valueOf(await keeping, "a copy that nobody disturbed");
    assertEqual(valueOf(await other.list()), [kept], "The list");
  }),
  filesCheck(
    "asks the browser to keep everything only when told to, and hands on its answer",
    async ({ open, answerPersistence }) => {
      const files = open();
      answerPersistence(false);
      assertEqual(await files.askToPersist(), false, "The first answer");
      assertEqual(await files.isPersistent(), false, "Whether there is a promise after a no");
      answerPersistence(true);
      assertEqual(await files.isPersistent(), false, "Whether there is a promise before asking");
      assertEqual(await files.askToPersist(), true, "The second answer");
      assertEqual(await files.isPersistent(), true, "Whether there is a promise after a yes");
    },
  ),
  filesCheck(
    "begins every name it uses on the device with the internal id",
    async ({ open, leaveUnfinished, names }) => {
      valueOf(await open().keep(sourceOf(madeUpBytes(1000))));
      await leaveUnfinished(madeUpBytes(10));
      const used = await names();
      assertEqual(used.length >= 2, true, "Whether the bench found both files");
      const foreign = used.filter((name) => !name.startsWith(INTERNAL_ID));
      assertEqual(foreign, [], "The names without the internal id");
    },
  ),
];
