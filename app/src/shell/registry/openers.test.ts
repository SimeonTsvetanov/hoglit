// How the engine for a file is found. The two engines are made up: one knows the first letters of a tale, the other a mark
// further inside, as MOBI has one.
import {
  type BookFile,
  type FileOpener,
  type Failure,
  FIRST_BYTES,
  type KnowsFile,
  type Result,
} from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import type { RegistryOptions } from "./index.ts";
import { engineModule, shellModule, startWith } from "./test/example-modules.ts";

/** Makes a file of a `Blob`, as a picked or a stored file is one. */
function fileOf(text: string): BookFile {
  const blob = new Blob([text]);
  const read: BookFile["read"] = async (from, to) => ({
    ok: true,
    value: new Uint8Array(await blob.slice(from, to).arrayBuffer()),
  });
  return { size: blob.size, read };
}

const TALE = fileOf("TALE of the sea");
const POEM = fileOf("Of the land: POEM");
const LETTER = fileOf("Dear reader");

/** Makes an engine that knows this mark at this place. `load` shows whether it was loaded. */
function formatEngine(id: "engine.tale" | "engine.poem", mark: string, at: number) {
  const opener: FileOpener = { open: () => Promise.reject(new Error("No test opens a book")) };
  const load = vi.fn(() => Promise.resolve(opener));
  const knows = vi.fn<KnowsFile>(
    (firstBytes) => new TextDecoder().decode(firstBytes.subarray(at, at + mark.length)) === mark,
  );
  const module = engineModule(id, {
    switchedOff: { by: ["release", "personal"], readerNotices: "Such books do not open" },
    opens: { knows: () => Promise.resolve(knows), opener: load },
  });
  return { module, opener, load, knows };
}

/** Starts a registry with both engines and with `shell.import`, which looks for the engine of a file. */
function start(own: Pick<Partial<RegistryOptions>, "dormant" | "personalOff"> = {}) {
  const tale = formatEngine("engine.tale", "TALE", 0);
  const poem = formatEngine("engine.poem", "POEM", 13);
  const importer = shellModule("shell.import", { needs: ["shell.registry"] });
  const modules = [tale.module, poem.module, shellModule("shell.registry"), importer];
  const registry = startWith({ modules, ...own });
  return { tale, poem, registry, openerOf: registry.contextOf("shell.import").openerOf };
}

/** Returns the failure of a search that has to fail. */
function failureOf(found: Result<FileOpener>): Failure {
  if (found.ok) throw new Error("An engine was found.");
  return found.error;
}

describe("openerOf", () => {
  it("finds the engine by the content of the file, and never loads the other", async () => {
    const { tale, poem, openerOf } = start();
    expect(tale.load).not.toHaveBeenCalled();
    expect(await openerOf(POEM)).toEqual({ ok: true, value: poem.opener });
    expect(tale.load).not.toHaveBeenCalled();
    expect(await openerOf(TALE)).toEqual({ ok: true, value: tale.opener });
    expect(poem.load).toHaveBeenCalledOnce();
  });

  it("loads no engine for a file that nobody knows, and says so", async () => {
    const { tale, poem, openerOf } = start();
    for (const file of [LETTER, fileOf("")]) {
      expect(failureOf(await openerOf(file)).code).toBe("FORMAT_UNKNOWN");
    }
    expect(tale.load).not.toHaveBeenCalled();
    expect(poem.load).not.toHaveBeenCalled();
  });

  it.each([
    ["release", { dormant: new Set(["engine.tale"] as const) }],
    ["personal", { personalOff: new Set(["engine.tale"]) }],
  ])("gives another reason when the %s switch keeps the engine off", async (name, own) => {
    const { tale, poem, openerOf } = start(own);
    expect(failureOf(await openerOf(TALE))).toEqual({
      code: "FORMAT_OFF",
      cause: `engine.tale knows this file, and its switch "${name}" is off.`,
    });
    expect(tale.load).not.toHaveBeenCalled();
    expect(await openerOf(POEM)).toEqual({ ok: true, value: poem.opener });
  });

  it("asks the switches each time, so a format works as soon as the reader turns it on", async () => {
    const { tale, registry, openerOf } = start({ personalOff: new Set(["engine.tale"]) });
    await registry.setPersonal("engine.tale", true);
    expect(await openerOf(TALE)).toEqual({ ok: true, value: tale.opener });
  });

  it("reads the beginning of the file once, however long it is, and shows it to every engine", async () => {
    const { tale, poem, openerOf } = start();
    const read = vi.fn(fileOf(`TALE${" of the sea".repeat(FIRST_BYTES)}`).read);
    await openerOf({ size: 300_000_000, read });
    // Written out: with less the mark of a real format could be cut off, and more would be read of every file.
    expect(read).toHaveBeenCalledExactlyOnceWith(0, 4096);
    for (const { knows } of [tale, poem]) {
      expect(knows.mock.lastCall?.[0]).toHaveLength(FIRST_BYTES);
    }
  });

  it.each([{}, { dormant: new Set(["engine.poem"] as const) }])(
    "throws when two engines know the same file, also when one is off: %o",
    async (own) => {
      const { tale, poem, openerOf } = start(own);
      await expect(openerOf(fileOf("TALE and also POEM"))).resolves.toMatchObject({ ok: true });
      await expect(openerOf(fileOf("TALE, then a POEM"))).rejects.toThrow(
        "engine.tale and engine.poem both know the same file, and only one engine may. " +
          'Make "opens.knows" stricter in the manifest of the engine that is wrong, and add such a file to its tests.',
      );
      expect(tale.load).toHaveBeenCalledOnce();
      expect(poem.load).not.toHaveBeenCalled();
    },
  );

  it("hands on the failure of a file that cannot be read", async () => {
    const error: Failure = { code: "STORAGE_BLOCKED" };
    const read = () => Promise.resolve({ ok: false, error } as const);
    expect(failureOf(await start().openerOf({ size: 5, read }))).toBe(error);
  });

  it("says that an engine did not load, and tries again the next time", async () => {
    const { tale, openerOf } = start();
    const cause = new Error("no connection");
    tale.load.mockRejectedValueOnce(cause);
    expect(failureOf(await openerOf(TALE))).toEqual({ code: "ENGINE_NOT_LOADED", cause });
    expect(await openerOf(TALE)).toEqual({ ok: true, value: tale.opener });
  });

  it("is refused to a module whose manifest does not name the registry", () => {
    const { openerOf } = startWith({ modules: [shellModule("shell.look")] }).contextOf(
      "shell.look",
    );
    expect(() => openerOf(TALE)).toThrow(
      "shell.look may not use shell.registry, because its manifest does not name it.",
    );
  });
});
