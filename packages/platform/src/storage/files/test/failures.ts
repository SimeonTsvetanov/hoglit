// What a body promises when a file cannot be kept: a code for the reader, and nothing half kept.
import type { BookFile, Bytes, ErrorCode } from "@app/core/contracts";
import { assertEqual, assertFails, assertRejects, valueOf } from "@app/core/contracts/kit";
import type { StoredFilesPort } from "../port.ts";
import { filesCheck, type StoredFilesCheck, type Refusal } from "./bench.ts";
import { FOUR_MB, madeUpBytes, sha256Of, sourceOf } from "./made-up-files.ts";

/** Two pieces, so that the first one is already written when something goes wrong. */
const TWO_PIECES = FOUR_MB + 5;

/** Makes sure that a body holds the one small file, readable, and not a byte more. */
async function assertHoldsOnly(files: StoredFilesPort, fingerprint: string): Promise<void> {
  assertEqual(valueOf(await files.list()), [{ fingerprint, bytes: 1000 }], "The list");
  assertEqual(valueOf(await files.countBytes()), 1000, "The space used");
  const earlier = valueOf(await files.open(fingerprint));
  const bytes = earlier && valueOf(await earlier.read(0, 1000));
  assertEqual(bytes && (await sha256Of(bytes)), fingerprint, "The file kept before");
}

function refusedCopy(how: Refusal, code: ErrorCode, promise: string): StoredFilesCheck {
  return filesCheck(promise, async ({ open, refuseSecondPieces }) => {
    const { fingerprint } = valueOf(await open().keep(sourceOf(madeUpBytes(1000))));
    refuseSecondPieces(how);
    const files = open();
    assertFails(await files.keep(sourceOf(madeUpBytes(TWO_PIECES))), code);
    await assertHoldsOnly(files, fingerprint);
  });
}

/** Makes a file whose first piece can be read and whose second one gives this answer. */
function failingSource(second: BookFile["read"]): BookFile {
  const bytes = madeUpBytes(TWO_PIECES);
  return {
    size: bytes.length,
    read: (from, to) => (from === 0 ? sourceOf(bytes).read(from, to) : second(from, to)),
  };
}

/** Makes files that are not what they say, each with its fault. The first two go wrong when a piece is already written. */
function untrueSources(): readonly (readonly [string, BookFile])[] {
  const answering = (value: Bytes) => () => Promise.resolve({ ok: true, value } as const);
  const handedOn = madeUpBytes(5);
  structuredClone(handedOn.buffer, { transfer: [handedOn.buffer] });
  return [
    ["A file that ends before its size", failingSource(answering(madeUpBytes(2)))],
    [
      "A source that breaks off",
      failingSource(() => Promise.reject(new Error("The source broke off."))),
    ],
    ["A file that goes on after its size", { size: 5, read: answering(madeUpBytes(6)) }],
    ["A piece whose memory went to somebody else", { size: 5, read: answering(handedOn) }],
    ["A size that is no number", { size: Number.NaN, read: answering(madeUpBytes(5)) }],
    ["A size below 0", { size: -5, read: answering(madeUpBytes(5)) }],
  ];
}

/** Texts that are too short, too long or of other characters, and two paths with a fingerprint in them. */
const NO_FINGERPRINTS = [
  "",
  "../records",
  "a".repeat(63),
  "a".repeat(65),
  "A".repeat(64),
  "g".repeat(64),
  `../${"a".repeat(64)}`,
  `${"a".repeat(64)}/x`,
];

/** Refused writes, sources that cannot be read, and mistakes of the caller. */
export const FAILURE_CHECKS: readonly StoredFilesCheck[] = [
  refusedCopy(
    "full",
    "STORAGE_FULL",
    "answers STORAGE_FULL when the disk is full, and nothing is half kept",
  ),
  refusedCopy(
    "fullWithoutError",
    "STORAGE_FULL",
    "answers STORAGE_FULL when the disk takes fewer bytes and says nothing, and nothing is half kept",
  ),
  refusedCopy(
    "blocked",
    "STORAGE_BLOCKED",
    "answers STORAGE_BLOCKED when the device refuses, and nothing is half kept",
  ),
  filesCheck(
    "hands on the failure of a source that cannot be read to its end, and nothing is half kept",
    async ({ open }) => {
      const files = open();
      const { fingerprint } = valueOf(await files.keep(sourceOf(madeUpBytes(1000))));
      // No failure of a storage, so that nobody can take it for one of the body.
      const source = failingSource(() =>
        Promise.resolve({ ok: false, error: { code: "RECORD_DAMAGED" } }),
      );
      assertFails(await files.keep(source), "RECORD_DAMAGED");
      await assertHoldsOnly(files, fingerprint);
    },
  ),
  filesCheck(
    "takes no file whose size is not true, or whose reading breaks off",
    async ({ open }) => {
      const files = open();
      const { fingerprint } = valueOf(await files.keep(sourceOf(madeUpBytes(1000))));
      for (const [what, source] of untrueSources()) {
        const kept = await files.keep(source);
        assertEqual(kept.ok ? "a success" : kept.error.code, "STORAGE_BLOCKED", what);
      }
      await assertHoldsOnly(files, fingerprint);
    },
  ),
  filesCheck(
    "rejects a text that is no fingerprint, wherever it is handed over",
    async ({ open }) => {
      const files = open();
      for (const text of NO_FINGERPRINTS) {
        await assertRejects(files.open(text), `Opening "${text}"`);
        await assertRejects(files.remove(text), `Removing "${text}"`);
      }
    },
  ),
];
