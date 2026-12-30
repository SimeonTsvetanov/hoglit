// Whole books, there and back: what is written is opened by the engines that read such files.
import type { EngineManifest, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { PageTarget } from "@app/core/convert";
import { fileOf } from "@app/engines/books/kit";
import { engineEpub } from "@app/engines/epub";
import { engineFb2 } from "@app/engines/fb2";
import { readBook } from "@app/samples";
import { describe, expect, it } from "vitest";
import { convertBook, findPossible } from "./convert-book.ts";
import type { Wishes } from "./wishes.ts";

const open = async (
  bytes: Uint8Array<ArrayBuffer>,
  { opens }: Pick<EngineManifest, "opens">,
): Promise<Publication> => {
  const opener = await opens?.opener();
  if (opener === undefined || opener.medium === "audio") {
    throw new Error("This engine opens no book.");
  }
  return valueOf(await opener.open(fileOf(bytes)));
};
const openSample = (name: Parameters<typeof readBook>[0]): Promise<Publication> =>
  open(readBook(name), engineEpub);

const wishesFor = (target: PageTarget): Wishes => ({
  target,
  // Without a repair, because only a browser can draw pictures: tests/e2e/shipped/converter.spec.ts tries that.
  repairFor: undefined,
  labels: { contents: "Contents", cover: "Cover" },
  made: { id: "6f1d1d0e-5a0b-4d5e-9b0e-2f5f0a5d7c11", at: new Date(Date.UTC(2026, 11, 30)) },
});

async function convert(book: Publication, target: PageTarget): Promise<Uint8Array<ArrayBuffer>> {
  const made = valueOf(
    await convertBook(book, wishesFor(target), {
      onProgress: () => undefined,
      signal: new AbortController().signal,
    }),
  );
  if (made === undefined) throw new Error("The conversion stopped by itself.");
  return new Uint8Array(await made.file.arrayBuffer());
}

/** Returns the letters of a book without its gaps: between two chapters a gap has no meaning, and a cut chapter has one less. */
async function lettersOf(book: Publication): Promise<string> {
  let letters = "";
  for (let chapter = 0; chapter < book.chapterCount; chapter += 1) {
    const { html } = valueOf(await book.loadChapter(chapter));
    letters += html.replaceAll(/<[^>]*>|\s+/g, "");
  }
  return letters;
}

describe.each(["epub", "kepub"] as const)("as %s", (target) => {
  it.each(["alice", "magi", "walden-economy"] as const)(
    "%s keeps its title, its authors, its contents and every letter",
    async (name) => {
      const before = await openSample(name);
      const after = await open(await convert(before, target), engineEpub);
      expect(after.title).toBe(before.title);
      expect(after.authors).toEqual(before.authors);
      expect(after.language).toBe(before.language);
      const [old, now] = [
        valueOf(await before.countOutline()),
        valueOf(await after.countOutline()),
      ];
      expect(now.contents.map(({ title }) => title)).toEqual(
        old.contents.map(({ title }) => title),
      );
      expect(await lettersOf(after)).toBe(await lettersOf(before));
    },
  );
});

it("an FB2 opens again with its title and its text", async () => {
  const before = await openSample("magi");
  const after = await open(await convert(before, "fb2"), engineFb2);
  expect(after.title).toBe(before.title);
  expect((await lettersOf(after)).length).toBeGreaterThan((await lettersOf(before)).length * 0.98);
});

it("a text begins with the mark by which old readers know its letters", async () => {
  const bytes = await convert(await openSample("magi"), "txt");
  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(new TextDecoder().decode(bytes)).toContain("One dollar and eighty-seven cents");
});

it("says what a novel can become", async () => {
  const { nature, targets } = valueOf(await findPossible(await openSample("alice")));
  expect(nature).toBe("text");
  expect(targets).not.toContain("cbz");
});

it("gives nothing after a stop", async () => {
  const stopper = new AbortController();
  stopper.abort();
  const made = await convertBook(await openSample("alice"), wishesFor("epub"), {
    onProgress: () => undefined,
    signal: stopper.signal,
  });
  expect(valueOf(made)).toBeUndefined();
});
