// What a body promises about keeping a file and reading it again.
import type { BookFile } from "@app/core/contracts";
import { assertEqual, valueOf } from "@app/core/contracts/kit";
import type { StoredFilesPort } from "../port.ts";
import { filesCheck, type StoredFilesCheck } from "./bench.ts";
import { FOUR_MB, madeUpBytes, sha256Of, sourceOf } from "./made-up-files.ts";

/** Around the size of a piece a copy goes wrong most easily. */
const SIZES = [0, 1, 1000, FOUR_MB, 2 * FOUR_MB + 3];

/** Reads a stored file whole and returns its fingerprint, computed by others. Bytes in a message would fill the screen. */
async function fingerprintOfKept(files: StoredFilesPort, fingerprint: string): Promise<string> {
  const file = valueOf(await files.open(fingerprint));
  if (file === undefined) return "no file";
  return sha256Of(valueOf(await file.read(0, file.size)));
}

/** Keeping, reading a part, and the same bytes a second time. */
export const COPY_CHECKS: readonly StoredFilesCheck[] = [
  filesCheck("keeps every byte, under the SHA-256 of them all", async ({ open }) => {
    const files = open();
    for (const size of SIZES) {
      const bytes = madeUpBytes(size);
      const fingerprint = await sha256Of(bytes);
      const kept = valueOf(await files.keep(sourceOf(bytes)));
      assertEqual(kept, { fingerprint, bytes: size }, `The answer to ${String(size)} bytes`);
      assertEqual(await fingerprintOfKept(files, fingerprint), fingerprint, "What was kept");
      assertEqual(bytes.length, size, "The size of the source afterwards");
    }
  }),
  filesCheck("reads its source once, in order and at most 4 MB at a time", async ({ open }) => {
    const bytes = madeUpBytes(FOUR_MB + 5);
    const asked: (readonly [number, number])[] = [];
    const source: BookFile = {
      size: bytes.length,
      read: (from, to) => {
        asked.push([from, to]);
        return sourceOf(bytes).read(from, to);
      },
    };
    valueOf(await open().keep(source));
    const inOrder = [
      [0, FOUR_MB],
      [FOUR_MB, FOUR_MB + 5],
    ];
    assertEqual(asked, inOrder, "What the source was asked for");
  }),
  filesCheck("gives back a part of a file, and the file for the browser", async ({ open }) => {
    const files = open();
    const bytes = madeUpBytes(1000);
    const { fingerprint } = valueOf(await files.keep(sourceOf(bytes)));
    const file = valueOf(await files.open(fingerprint));
    if (file === undefined) throw new Error("The file that was just kept is not there.");
    assertEqual(file.size, 1000, "The size");
    const middle = valueOf(await file.read(300, 400));
    assertEqual([...middle], [...bytes.subarray(300, 400)], "The bytes from 300 to 400");
    const end = valueOf(await file.read(990, 2000));
    assertEqual([...end], [...bytes.subarray(990)], "The bytes from 990 to beyond the end");
    const forBrowser = new Uint8Array(await (file.blob ?? new Blob()).arrayBuffer());
    assertEqual([...forBrowser], [...bytes], "The blob");
  }),
  filesCheck(
    "keeps the same bytes once, also when they come at the same time",
    async ({ open }) => {
      const files = open();
      const bytes = madeUpBytes(FOUR_MB + 5);
      const other = madeUpBytes(1000, 2);
      const answers = await Promise.all([
        files.keep(sourceOf(bytes)),
        files.keep(sourceOf(bytes)),
        files.keep(sourceOf(other)),
      ]);
      answers.push(await files.keep(sourceOf(bytes)));
      const fingerprints = new Set(answers.map((answer) => valueOf(answer).fingerprint));
      assertEqual(fingerprints.size, 2, "The number of fingerprints");
      assertEqual(valueOf(await files.list()).length, 2, "The number of files");
      const used = valueOf(await files.countBytes());
      assertEqual(used, bytes.length + other.length, "The space used");
    },
  ),
  filesCheck("leaves a file alone that somebody reads while it comes again", async ({ open }) => {
    const files = open();
    const bytes = madeUpBytes(1000);
    const { fingerprint } = valueOf(await files.keep(sourceOf(bytes)));
    const reading = valueOf(await files.open(fingerprint));
    valueOf(await files.keep(sourceOf(bytes)));
    const part = reading && valueOf(await reading.read(0, 1000));
    assertEqual(part?.length, 1000, "The number of bytes read from the file that was open");
  }),
  filesCheck("still has everything when it is opened again", async ({ open }) => {
    const bytes = madeUpBytes(1000);
    const { fingerprint } = valueOf(await open().keep(sourceOf(bytes)));
    const later = open();
    assertEqual(await fingerprintOfKept(later, fingerprint), fingerprint, "What was kept");
    assertEqual(valueOf(await later.list()), [{ fingerprint, bytes: 1000 }], "The list");
  }),
];
