// A file whose reading ends when the reader stops the import.
import type { Bytes, Result } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { describe, expect, it } from "vitest";
import { stopReading } from "./stop-reading.ts";

const BYTES = new Uint8Array([1, 2, 3]);

/** A file that answers when the test lets it. */
function giveSlowFile(): { file: GivenFile; answer: () => void } {
  const { promise, resolve } = Promise.withResolvers<Result<Bytes>>();
  return {
    file: { name: "sea.tale", size: BYTES.length, read: () => promise },
    answer: () => {
      resolve({ ok: true, value: BYTES });
    },
  };
}

describe("stopReading", () => {
  it("reads as the file does until the import is stopped", async () => {
    const { file, answer } = giveSlowFile();
    const read = stopReading(file, new AbortController().signal).read(0, 3);
    answer();
    expect(await read).toEqual({ ok: true, value: BYTES });
  });

  it("ends a question that waits for its part, and every later one", async () => {
    const { file } = giveSlowFile();
    const stop = new AbortController();
    const stoppable = stopReading(file, stop.signal);
    const waiting = stoppable.read(0, 3);
    stop.abort();
    expect(await waiting).toMatchObject({ ok: false, error: { code: "FILE_NOT_READ" } });
    expect(await stoppable.read(0, 3)).toMatchObject({ ok: false });
  });

  it("is the file itself when nobody can stop the import", () => {
    const { file } = giveSlowFile();
    expect(stopReading(file, undefined)).toBe(file);
  });
});
