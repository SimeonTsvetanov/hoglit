// Runs in Node: takes a book from the sample shelf apart, so that a spec can give its files to the page.
import { type BookName, readBook } from "@app/samples";
import { readZip } from "../../../../samples/src/test/read-zip.ts";

/** The files of a book by their path in the archive, each in base64, because only plain values reach the page. */
export type SampleFiles = Readonly<Record<string, string>>;

/** Returns the files of a sample book. */
export function readSampleFiles(name: BookName): SampleFiles {
  return Object.fromEntries(
    readZip(readBook(name)).map(({ path, bytes }) => [path, Buffer.from(bytes).toString("base64")]),
  );
}

/** Returns the paths of the chapters of a sample, without its contents. */
export function listChapters(files: SampleFiles): readonly string[] {
  return Object.keys(files).filter((path) => /(?<!toc|contents)\.x?html$/.test(path));
}
