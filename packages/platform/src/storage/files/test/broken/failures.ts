// Bodies that say the wrong thing about a file that cannot be kept, or keep it all the same.
import { type Bytes, type ErrorCode, INTERNAL_ID, type PlainErrorCode } from "@app/core/contracts";
import { createMemoryFiles, type MemoryDisk } from "../../memory-files.ts";
import type { StoredFilesPort } from "../../port.ts";
import type { OpenOverDisk } from "../memory-files-bench.ts";
import { brokenFiles, type BrokenFilesBody, brokenKeep, DONE } from "./break.ts";

/** Answers a refused copy with other codes. */
const retelling = (codes: Partial<Record<ErrorCode, PlainErrorCode>>): OpenOverDisk =>
  brokenKeep(async (keep, source) => {
    const kept = await keep(source);
    if (kept.ok) return kept;
    const code = codes[kept.error.code];
    return code === undefined ? kept : { ok: false, error: { code } };
  });

/** Makes a piece of the wrong length fit before the body sees it. */
const believing = (makeFit: (piece: Bytes, expected: number) => Bytes): OpenOverDisk =>
  brokenKeep((keep, { size, read }) =>
    keep({
      size,
      read: async (from, to) => {
        const piece = await read(from, to);
        return piece.ok ? { ok: true, value: makeFit(piece.value, to - from) } : piece;
      },
    }),
  );

/** Each breaks a promise of `test/failures.ts`. */
export const WRONG_ABOUT_FAILURES: readonly BrokenFilesBody[] = [
  {
    fault: "calls a full disk blocked",
    open: retelling({ STORAGE_FULL: "STORAGE_BLOCKED" }),
    breaks: [
      "answers STORAGE_FULL when the disk is full, and nothing is half kept",
      "answers STORAGE_FULL when the disk takes fewer bytes and says nothing, and nothing is half kept",
    ],
  },
  {
    fault: "calls a blocked device full",
    open: retelling({ STORAGE_BLOCKED: "STORAGE_FULL" }),
    breaks: [
      "answers STORAGE_BLOCKED when the device refuses, and nothing is half kept",
      "takes no file whose size is not true, or whose reading breaks off",
    ],
  },
  {
    fault: "takes the failure of a source for its own",
    open: retelling({ RECORD_DAMAGED: "STORAGE_BLOCKED" }),
    breaks: [
      "hands on the failure of a source that cannot be read to its end, and nothing is half kept",
    ],
  },
  {
    fault: "believes a disk that took fewer bytes",
    open: ({ disk }: { readonly disk: MemoryDisk }): StoredFilesPort => {
      const { append } = disk;
      disk.append = (path, piece) => {
        append(path, piece);
        return piece.length;
      };
      return createMemoryFiles({ disk });
    },
    breaks: [
      "answers STORAGE_FULL when the disk takes fewer bytes and says nothing, and nothing is half kept",
    ],
  },
  {
    fault: "leaves the first piece behind when the second fails",
    open: brokenKeep(async (keep, source, { files }) => {
      const kept = await keep(source);
      if (!kept.ok) files.set(`${INTERNAL_ID}/unfinished/a`, new Blob(["half"]));
      return kept;
    }),
    breaks: [
      "answers STORAGE_FULL when the disk is full, and nothing is half kept",
      "answers STORAGE_FULL when the disk takes fewer bytes and says nothing, and nothing is half kept",
      "answers STORAGE_BLOCKED when the device refuses, and nothing is half kept",
      "hands on the failure of a source that cannot be read to its end, and nothing is half kept",
      "takes no file whose size is not true, or whose reading breaks off",
    ],
  },
  {
    fault: "takes a file that ends before its size",
    open: believing((piece, expected) =>
      piece.length < expected ? new Uint8Array(expected) : piece,
    ),
    breaks: ["takes no file whose size is not true, or whose reading breaks off"],
  },
  {
    fault: "takes a file that goes on after its size",
    open: believing((piece, expected) => piece.subarray(0, expected)),
    breaks: ["takes no file whose size is not true, or whose reading breaks off"],
  },
  {
    fault: "takes a size that is no number of bytes for 0",
    open: brokenKeep((keep, { size, read }) => keep({ size: size > 0 ? size : 0, read })),
    breaks: ["takes no file whose size is not true, or whose reading breaks off"],
  },
  {
    fault: "finds nothing under a text that is no fingerprint",
    open: brokenFiles(({ open }) => ({
      open: (text) => open(text).catch(() => DONE),
    })),
    breaks: ["rejects a text that is no fingerprint, wherever it is handed over"],
  },
  {
    fault: "removes nothing under a text that is no fingerprint",
    open: brokenFiles(({ remove }) => ({
      remove: (text) => remove(text).catch(() => DONE),
    })),
    breaks: ["rejects a text that is no fingerprint, wherever it is handed over"],
  },
];
