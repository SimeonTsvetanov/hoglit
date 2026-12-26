// The backup file, written and read again; what other programs say of it; and what is no backup or a broken one.
import { INTERNAL_ID, type BookFile, type Bytes, type StoredRecord } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type BackupContent, openBackup, packBackup } from "./backup-file.ts";
import { checksumOf } from "./checksum.ts";
import { layOutZip } from "./lay-out-zip.ts";
import { readZip } from "./read-zip.ts";

const ABOUT = { madeAt: 1_798_243_200_000, appVersion: "B1xq" };
const TEXT = new TextEncoder();

/** A file in memory, as an engine gets every file. */
const fileOf = (bytes: Bytes): BookFile => ({
  size: bytes.length,
  read: (from, to) => Promise.resolve({ ok: true, value: bytes.slice(from, to) }),
});

const readAll = async (file: BookFile): Promise<Bytes> => valueOf(await file.read(0, file.size));

const contentOf = (
  records: Readonly<Record<string, readonly StoredRecord[]>>,
  files: Readonly<Record<string, Bytes>> = {},
): BackupContent => ({
  about: ABOUT,
  records: new Map(Object.entries(records)),
  files: new Map(Object.entries(files).map(([name, bytes]) => [name, fileOf(bytes)])),
});

/** Packs it and hands out its bytes. */
async function pack(content: BackupContent): Promise<Bytes> {
  const packed = valueOf(await packBackup(content));
  if (packed === undefined) throw new Error("Nobody has stopped it.");
  return readAll(packed);
}

const NOTE = { id: "a", version: 26, text: "Морето беше тихо.", unknown: { deep: [1, null] } };

describe("a backup", () => {
  it("gives back every record and every file as it was", async () => {
    const cover = TEXT.encode("a picture");
    const bytes = await pack(
      contentOf({ note: [NOTE], session: [] }, { c0fe: cover, empty: new Uint8Array() }),
    );
    const { about, records, files } = valueOf(await openBackup(fileOf(bytes)));
    expect(about).toEqual(ABOUT);
    expect([...records]).toEqual([
      ["note", [NOTE]],
      ["session", []],
    ]);
    expect([...files.keys()]).toEqual(["c0fe", "empty"]);
    for (const [name, file] of files) {
      expect(await readAll(file)).toEqual(name === "c0fe" ? cover : new Uint8Array());
    }
  });

  it("gives back whatever a record can hold", async () => {
    const record = fc.record({
      id: fc.string({ minLength: 1 }),
      version: fc.nat(),
      anything: fc.jsonValue(),
    });
    await fc.assert(
      fc.property(fc.array(record), fc.uint8Array({ maxLength: 200 }), async (kept, bytes) => {
        const packed = await pack(contentOf({ kind: kept }, { file: Uint8Array.from(bytes) }));
        const { records, files } = valueOf(await openBackup(fileOf(packed)));
        expect(records.get("kind")).toEqual(JSON.parse(JSON.stringify(kept)));
        const [file] = files.values();
        expect(file && (await readAll(file))).toEqual(Uint8Array.from(bytes));
      }),
      { numRuns: 60 },
    );
  });

  it("is a ZIP that another program opens and finds whole", async () => {
    const bytes = await pack(contentOf({ note: [NOTE] }, { c0fe: TEXT.encode("a picture") }));
    const reader = new ZipReader(new Uint8ArrayReader(bytes), {
      checkCrc32: true,
      useWebWorkers: false,
    });
    const found = new Map<string, string>();
    for (const entry of await reader.getEntries()) {
      if (entry.directory) continue;
      found.set(
        entry.filename,
        new TextDecoder().decode(await entry.getData(new Uint8ArrayWriter())),
      );
    }
    expect([...found.keys()]).toEqual(["about.json", "records.json", "files/c0fe"]);
    expect(found.get("files/c0fe")).toBe("a picture");
    expect(JSON.parse(found.get("records.json") ?? "")).toEqual({ note: [NOTE] });
  });

  it("reads any part of itself, also across the edge between two files", async () => {
    const packed = valueOf(
      await packBackup(
        contentOf({ note: [NOTE] }, { a: TEXT.encode("first"), b: TEXT.encode("second") }),
      ),
    );
    if (packed === undefined) throw new Error("Nobody has stopped it.");
    const all = await readAll(packed);
    await fc.assert(
      fc.property(fc.nat(packed.size), fc.nat(packed.size), async (one, other) => {
        const [from, to] = [Math.min(one, other), Math.max(one, other)];
        expect(valueOf(await packed.read(from, to))).toEqual(all.slice(from, to));
      }),
    );
  });

  it("tells how far it is, and stops when it is told to", async () => {
    const [heard, stop] = [[] as number[], new AbortController()];
    const files = { a: new Uint8Array(5_000_000), b: new Uint8Array(3) };
    const onProgress = (done: number, all: number): void => {
      heard.push(done);
      expect(all).toBe(5_000_003);
    };
    valueOf(await packBackup(contentOf({}, files), { onProgress }));
    expect(heard).toEqual([4_000_000, 5_000_000, 5_000_003]);
    const stopped = await packBackup(contentOf({}, files), {
      onProgress: () => {
        stop.abort();
      },
      signal: stop.signal,
    });
    expect(stopped).toEqual({ ok: true, value: undefined });
  });

  it("is not made when a file cannot be read to its end", async () => {
    const short: BookFile = { ...fileOf(new Uint8Array(3)), size: 9 };
    const files = new Map([["a", short]]);
    expect(await packBackup({ ...contentOf({}), files })).toMatchObject({
      error: { code: "FILE_NOT_READ" },
    });
  });
});

describe("a file that is no backup", () => {
  /** Makes a ZIP with other hands than ours. */
  async function zipOf(files: Readonly<Record<string, string>>, level = 0): Promise<BookFile> {
    const writer = new ZipWriter(new Uint8ArrayWriter(), { level, useWebWorkers: false });
    for (const [name, text] of Object.entries(files)) {
      await writer.add(name, new Uint8ArrayReader(TEXT.encode(text)));
    }
    return fileOf(Uint8Array.from(await writer.close()));
  }
  const about = (change: object = {}): string =>
    JSON.stringify({ what: `${INTERNAL_ID}.backup`, form: 1, ...ABOUT, ...change });

  it("is recognised, whatever it is", async () => {
    const others = [
      fileOf(new Uint8Array()),
      fileOf(TEXT.encode("{}")),
      await zipOf({ mimetype: "application/epub+zip" }),
      await zipOf({ "about.json": "{}", "records.json": "{}" }),
      await zipOf({ "about.json": "PK", "records.json": "{}" }),
    ];
    for (const other of others) {
      expect(await openBackup(other)).toMatchObject({ error: { code: "BACKUP_UNKNOWN" } });
    }
  });

  it("is a newer one, and then the app says so", async () => {
    const newer = await zipOf({ "about.json": about({ form: 2 }), "records.age": "?" });
    expect(await openBackup(newer)).toMatchObject({ error: { code: "BACKUP_NEWER" } });
  });

  it("is a broken one, and then the app says so", async () => {
    const whole = await pack(contentOf({ note: [NOTE] }, { a: new Uint8Array(1000) }));
    const broken = [
      fileOf(whole.slice(0, -40)),
      await zipOf({ "about.json": about() }),
      await zipOf({ "about.json": about(), "records.json": "[]" }),
      await zipOf({ "about.json": about(), "records.json": '{"note":[' }),
      await zipOf({ "about.json": about(), "records.json": '{"note":{}}' }),
      await zipOf(
        { "about.json": about(), "records.json": JSON.stringify({ a: ["b".repeat(900)] }) },
        6,
      ),
    ];
    for (const one of broken) {
      expect(await openBackup(one)).toMatchObject({ error: { code: "BACKUP_DAMAGED" } });
    }
  });

  it("never ends the app, wherever a bit of it is wrong", async () => {
    const whole = await pack(contentOf({ note: [NOTE] }, { a: TEXT.encode("a picture") }));
    await fc.assert(
      fc.property(
        fc.nat(whole.length - 1),
        fc.integer({ min: 1, max: 255 }),
        async (at, change) => {
          const bytes = Uint8Array.from(whole, (byte, index) =>
            index === at ? byte ^ change : byte,
          );
          const opened = await openBackup(fileOf(bytes));
          if (opened.ok) {
            for (const file of opened.value.files.values()) await file.read(0, file.size);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it("answers with the failure of the file itself when that cannot be read", async () => {
    const whole = fileOf(await pack(contentOf({})));
    const gone = { ok: false, error: { code: "FILE_NOT_READ" } } as const;
    const later: BookFile = {
      ...whole,
      read: (from, to) => (from === 0 && to === 2 ? whole.read(from, to) : Promise.resolve(gone)),
    };
    expect(await openBackup({ ...whole, read: () => Promise.resolve(gone) })).toEqual(gone);
    expect(await openBackup(later)).toEqual(gone);
  });
});

describe("a library that is larger than 4 GB", () => {
  it("has its files in the larger form of the ZIP, and they are found again", async () => {
    // Nobody has 5 GB in memory: the file is a hole with a word at its end.
    const [size, word] = [5_000_000_000, TEXT.encode("the end")];
    const huge = (from: number, to: number): Bytes =>
      Uint8Array.from(
        { length: to - from },
        (_, at) => word[from + at - (size - word.length)] ?? 0,
      );
    const entries = [
      { path: "huge", size, checksum: 7 },
      { path: "small", size: word.length, checksum: checksumOf(word) },
    ];
    const { headers, end } = layOutZip(entries);
    const parts = [
      {
        size: headers[0]?.length ?? 0,
        read: (from: number, to: number) => headers[0]?.slice(from, to),
      },
      { size, read: huge },
      {
        size: headers[1]?.length ?? 0,
        read: (from: number, to: number) => headers[1]?.slice(from, to),
      },
      { size: word.length, read: (from: number, to: number) => word.slice(from, to) },
      { size: end.length, read: (from: number, to: number) => end.slice(from, to) },
    ];
    const zip: BookFile = {
      size: parts.reduce((sum, part) => sum + part.size, 0),
      read: (from, to) => {
        const found: number[] = [];
        let begin = 0;
        for (const part of parts) {
          const [first, last] = [Math.max(from - begin, 0), Math.min(to - begin, part.size)];
          if (first < last) found.push(...(part.read(first, last) ?? []));
          begin += part.size;
        }
        return Promise.resolve({ ok: true, value: Uint8Array.from(found) });
      },
    };
    const files = valueOf(await readZip(zip));
    expect([...files].map(([path, file]) => [path, file.size])).toEqual([
      ["huge", size],
      ["small", word.length],
    ]);
    expect(await files.get("huge")?.read(size - word.length, size)).toEqual({
      ok: true,
      value: word,
    });
    expect(await files.get("small")?.read(0, 99)).toEqual({ ok: true, value: word });
  });
});
