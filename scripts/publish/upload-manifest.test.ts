import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { describeFile } from "./built-files.ts";
import { makeUploadManifest, refuseCutHashes } from "./upload-manifest.ts";

// A failure prints a seed and a path: `fc.assert(…, { seed, path })` repeats it.
describe("the hashes of any set of files", () => {
  const anyFile = fc.record({
    name: fc.stringMatching(/^[a-z]{1,8}$/),
    ending: fc.constantFrom(".js", ".css", ".png", ".html"),
    content: fc.uint8Array({ maxLength: 40 }),
  });

  it("are 32 hex characters, equal for the same content and ending, and different otherwise", async () => {
    await fc.assert(
      fc.property(fc.array(anyFile), anyFile, (others, first) => {
        // The first file twice, under another name, so that every case has two equal ones.
        const made = [first, { ...first, name: `${first.name}2` }, ...others].map((file) => ({
          same: `${file.ending} ${Buffer.from(file.content).toString("hex")}`,
          file: describeFile(`/${file.name}${file.ending}`, file.content),
        }));
        const manifest = makeUploadManifest(made.map(({ file }) => file));

        for (const { hash } of Object.values(manifest)) expect(hash).toMatch(/^[0-9a-f]{32}$/);
        for (const a of made) {
          for (const b of made) expect(a.file.hash === b.file.hash).toBe(a.same === b.same);
        }
      }),
    );
  });
});

describe("makeUploadManifest", () => {
  it("lists each file by its path in the build, with its size in bytes and not in letters", () => {
    const file = describeFile("/index.html", Buffer.from("таралеж"));
    expect(makeUploadManifest([file])).toEqual({ "/index.html": { hash: file.hash, size: 14 } });
  });
});

describe("refuseCutHashes", () => {
  it.each(["2811e311ad1a4ce8", "", "2811E311AD1A4CE89F84FE61796F162C", "z".repeat(32)])(
    "names the file whose hash is %j",
    (hash) => {
      const good = { hash: "2811e311ad1a4ce89f84fe61796f162c", size: 1 };
      expect(() => {
        refuseCutHashes({ "/good.css": good, "/cut.css": { hash, size: 1 } });
      }).toThrow(/^\/cut\.css: the hash is not 32 hex characters/);
      expect(() => {
        refuseCutHashes({ "/good.css": good });
      }).not.toThrow();
    },
  );
});
