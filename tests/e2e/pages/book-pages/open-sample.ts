// A small opener for the tests: it gives chapters of a sample book as a format engine would, but takes nothing out of them.
// So the cleaning of engine.pages meets the tricks of the hostile book as the book has them.
import type { ChapterDocument, Publication } from "@app/core/contracts";
import type { SampleFiles } from "./sample-files.ts";

/**
 * Opens chapters of a sample.
 *
 * @param chapters - The paths of the files that are the chapters, in their order.
 */
export function openSample(files: SampleFiles, chapters: readonly string[]): Publication {
  const paths = Object.keys(files);
  const bytesOf = (path: string): Uint8Array<ArrayBuffer> => {
    const packed = files[path];
    if (packed === undefined) throw new Error(`The sample has no ${path}.`);
    return Uint8Array.from(atob(packed), (byte) => byte.charCodeAt(0));
  };
  const textOf = (path: string): string => new TextDecoder().decode(bytesOf(path));
  return {
    format: "sample",
    title: "A sample",
    authors: [],
    language: "en",
    chapterCount: chapters.length,
    countOutline: () => Promise.reject(new Error("Nobody asks a sample for its outline.")),
    loadChapter: (chapter) => {
      const path = chapters[chapter] ?? "";
      const page = parsePage(textOf(path));
      namePictures(page, (address) => `file-${String(paths.indexOf(resolve(path, address)))}`);
      const styles = [...page.querySelectorAll('link[rel="stylesheet"], style')].map((element) => {
        if (element.localName === "style") return element.textContent;
        const sheet = resolve(path, element.getAttribute("href") ?? "");
        return sheet in files ? textOf(sheet) : "";
      });
      const value: ChapterDocument = { html: asHtml(page), styles };
      return Promise.resolve({ ok: true, value });
    },
    loadPicture: (name) => {
      const path = paths[Number(name.replace("file-", ""))];
      if (path === undefined) {
        return Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } });
      }
      const mediaType = path.endsWith(".svg") ? "image/svg+xml" : "image/png";
      return Promise.resolve({ ok: true, value: { bytes: bytesOf(path), mediaType } });
    },
    close: () => undefined,
  };
}

/** Reads a page as XML and, when it is none, as HTML: so also the page with the bomb is shown. */
function parsePage(text: string): Document {
  const page = new DOMParser().parseFromString(text, "application/xhtml+xml");
  if (page.querySelector("parsererror") === null) return page;
  return new DOMParser().parseFromString(text, "text/html");
}

/** Writes the name of each picture that the sample has beside its address, which stays. */
function namePictures(page: Document, nameOf: (address: string) => string): void {
  for (const element of page.querySelectorAll("img, image")) {
    const address = element.getAttribute("src") ?? element.getAttribute("href");
    const name = address === null ? undefined : nameOf(address);
    if (name !== undefined && name !== "file--1") element.setAttribute("data-picture", name);
  }
}

/** Returns the path in the archive to which an address in a file leads, or something that is no path of it. */
function resolve(from: string, address: string): string {
  return (
    URL.parse(address, `https://book.invalid/${from}`)?.href.replace("https://book.invalid/", "") ??
    ""
  );
}

/** Writes a page as HTML, also one that was read as XML or is only a drawing. */
function asHtml(page: Document): string {
  const box = document.implementation.createHTMLDocument().createElement("div");
  box.append(page.documentElement);
  return box.getHTML();
}
