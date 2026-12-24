// Bodies that are wrong about what lies on the device: removed files, leftovers, names and the promise of the browser.
import { valueOf } from "@app/core/contracts/kit";
import { brokenFiles, type BrokenFilesBody, brokenKeep, DONE } from "./break.ts";

/** Each breaks a promise of `test/folder.ts`. */
export const WRONG_ABOUT_THE_FOLDER: readonly BrokenFilesBody[] = [
  {
    fault: "calls a file that is not there a failure",
    open: brokenFiles(({ open }) => ({
      open: async (fingerprint) => {
        const opened = await open(fingerprint);
        const isMissing = opened.ok && opened.value === undefined;
        return isMissing ? { ok: false, error: { code: "STORAGE_BLOCKED" } } : opened;
      },
    })),
    breaks: [
      "has nothing at first, and says so",
      "removes a file, frees its space and touches no other",
    ],
  },
  {
    fault: "says that it removed a file and keeps it",
    open: brokenFiles(() => ({ remove: () => Promise.resolve(DONE) })),
    breaks: [
      "rejects a text that is no fingerprint, wherever it is handed over",
      "removes a file, frees its space and touches no other",
    ],
  },
  {
    fault: "lists a leftover as a file",
    open: brokenFiles(({ list }, { files }) => ({
      list: async () => {
        const listed = valueOf(await list());
        const leftovers = [...files.keys()].filter((path) => path.includes("/unfinished/"));
        const asFiles = leftovers.map((fingerprint) => ({ fingerprint, bytes: 300 }));
        return { ok: true, value: [...listed, ...asFiles] };
      },
    })),
    breaks: ["counts what an interrupted copy left behind, does not list it, and removes it"],
  },
  {
    fault: "does not count leftovers",
    open: brokenFiles(({ list }) => ({
      countBytes: async () => {
        const files = valueOf(await list());
        return { ok: true, value: files.reduce((sum, { bytes }) => sum + bytes, 0) };
      },
    })),
    breaks: ["counts what an interrupted copy left behind, does not list it, and removes it"],
  },
  {
    fault: "never removes leftovers",
    open: brokenFiles(() => ({ removeUnfinished: () => Promise.resolve(DONE) })),
    breaks: ["counts what an interrupted copy left behind, does not list it, and removes it"],
  },
  {
    fault: "takes the copy of another window for a leftover",
    open: brokenFiles((_, { files }) => ({
      removeUnfinished: () => {
        for (const path of files.keys()) if (path.includes("/unfinished/")) files.delete(path);
        return Promise.resolve(DONE);
      },
    })),
    breaks: ["takes no copy that is under way for a leftover"],
  },
  {
    fault: "asks the browser whenever somebody wants to know",
    open: brokenFiles(({ askToPersist }) => ({ isPersistent: askToPersist })),
    breaks: ["asks the browser to keep everything only when told to, and hands on its answer"],
  },
  {
    fault: "claims a promise that the browser did not give",
    open: brokenFiles(() => ({ askToPersist: () => Promise.resolve(true) })),
    breaks: ["asks the browser to keep everything only when told to, and hands on its answer"],
  },
  {
    fault: "keeps a note under a name of its own",
    open: brokenKeep(async (keep, source, { files }) => {
      const kept = await keep(source);
      files.set("lastFile", new Blob());
      return kept;
    }),
    breaks: ["begins every name it uses on the device with the internal id"],
  },
];
