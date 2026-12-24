// Bodies that keep or give back other bytes than they were given.
import type { BookFile } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { createMemoryFiles } from "../../memory-files.ts";
import { FOUR_MB, sha256Of } from "../made-up-files.ts";
import { brokenFiles, type BrokenFilesBody, brokenKeep, pathOf } from "./break.ts";

/** Each breaks a promise of `test/copies.ts`. */
export const WRONG_ABOUT_COPIES: readonly BrokenFilesBody[] = [
  {
    fault: "names a file after its first piece",
    open: brokenKeep(async (keep, source) => {
      const kept = await keep(source);
      if (!kept.ok || source.size <= FOUR_MB) return kept;
      const firstPiece = valueOf(await source.read(0, FOUR_MB));
      return { ok: true, value: { ...kept.value, fingerprint: await sha256Of(firstPiece) } };
    }),
    breaks: [
      "keeps every byte, under the SHA-256 of them all",
      "reads its source once, in order and at most 4 MB at a time",
      "takes no copy that is under way for a leftover",
    ],
  },
  {
    fault: "reads its source twice",
    open: brokenKeep(async (keep, source) => {
      for (let from = 0; from < source.size; from += FOUR_MB) {
        await source.read(from, Math.min(from + FOUR_MB, source.size)).catch(() => undefined);
      }
      return keep(source);
    }),
    breaks: ["reads its source once, in order and at most 4 MB at a time"],
  },
  {
    fault: "gives the whole file to who asks for a part",
    open: brokenFiles(({ open }) => ({
      open: async (fingerprint) => {
        const opened = await open(fingerprint);
        if (!opened.ok || opened.value === undefined) return opened;
        const { size, blob, read } = opened.value;
        return { ok: true, value: { size, blob, read: () => read(0, size) } };
      },
    })),
    breaks: ["gives back a part of a file, and the file for the browser"],
  },
  {
    fault: "keeps the same bytes a second time",
    open: brokenKeep(async (keep, source, { files }) => {
      const before = files.size;
      const kept = await keep(source);
      const isThereAlready = kept.ok && kept.value.bytes > 0 && files.size === before;
      if (isThereAlready) files.set(pathOf("0".repeat(64)), new Blob(["again"]));
      return kept;
    }),
    breaks: ["keeps the same bytes once, also when they come at the same time"],
  },
  {
    // As in a browser: a file that another one replaced can no longer be read.
    fault: "puts the same bytes in the place of a file that somebody reads",
    open: brokenFiles((files, disk) => ({
      keep: async (source) => {
        const kept = await files.keep(source);
        if (!kept.ok) return kept;
        const path = pathOf(kept.value.fingerprint);
        disk.files.set(path, new Blob([disk.files.get(path) ?? ""]));
        return kept;
      },
      open: async (fingerprint) => {
        const opened = await files.open(fingerprint);
        if (!opened.ok || opened.value === undefined) return opened;
        const { blob, size, read } = opened.value;
        const isReplaced = () => disk.files.get(pathOf(fingerprint)) !== blob;
        const readUnlessReplaced: BookFile["read"] = (from, to) =>
          isReplaced()
            ? Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } })
            : read(from, to);
        return { ok: true, value: { blob, size, read: readUnlessReplaced } };
      },
    })),
    breaks: ["leaves a file alone that somebody reads while it comes again"],
  },
  {
    fault: "forgets everything when it is closed",
    open: () => createMemoryFiles(),
    breaks: [
      "still has everything when it is opened again",
      "answers STORAGE_FULL when the disk is full, and nothing is half kept",
      "answers STORAGE_FULL when the disk takes fewer bytes and says nothing, and nothing is half kept",
      "answers STORAGE_BLOCKED when the device refuses, and nothing is half kept",
      "counts what an interrupted copy left behind, does not list it, and removes it",
      "takes no copy that is under way for a leftover",
      "asks the browser to keep everything only when told to, and hands on its answer",
      "begins every name it uses on the device with the internal id",
    ],
  },
];
