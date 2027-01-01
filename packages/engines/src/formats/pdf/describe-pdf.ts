// What a PDF says of itself: its title, who wrote it, its language and its contents.
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { cleanTitle, type ContentsLine, splitAuthors } from "@app/engines/books";
import { MOST_CONTENTS } from "./limits.ts";

/** What stands in the file about the book. */
export interface PdfInfo {
  readonly title: string;
  readonly authors: readonly string[];
  readonly language: string | undefined;
  readonly direction: "ltr" | "rtl";
}

/** Reads what the file says about the book. */
export async function readInfo(pdf: PDFDocumentProxy): Promise<PdfInfo> {
  const [{ info }, preferences] = await Promise.all([
    pdf.getMetadata(),
    pdf.getViewerPreferences(),
  ]);
  const said = new Map<string, unknown>(Object.entries(info));
  const language = textIn(said, "Language");
  return {
    title: cleanTitle(textIn(said, "Title")),
    authors: splitAuthors(textIn(said, "Author")),
    language: language === "" ? undefined : language,
    direction: preferences?.get("Direction") === "R2L" ? "rtl" : "ltr",
  };
}

function textIn(said: ReadonlyMap<string, unknown>, name: string): string {
  const value = said.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** An entry of the outline of a PDF, as pdf.js gives it. */
type OutlineEntry = Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>[number];

/** Lists the contents, each line with the number of its page. One that leads to no page is left out. */
export async function listContents(
  pdf: PDFDocumentProxy,
): Promise<readonly ContentsLine<number>[]> {
  const contents: ContentsLine<number>[] = [];
  const add = async (entries: readonly OutlineEntry[], depth: number): Promise<void> => {
    for (const { title, dest, items } of entries) {
      if (contents.length >= MOST_CONTENTS) return;
      const address = await findPage(pdf, dest);
      if (address !== undefined) contents.push({ title, depth, address });
      await add(items as readonly OutlineEntry[], depth + 1);
    }
  };
  await add((await readOutline(pdf)) ?? [], 0);
  return contents;
}

/** Many a file has none, of which the types of pdf.js say nothing. */
const readOutline = (pdf: PDFDocumentProxy): Promise<readonly OutlineEntry[] | null> =>
  pdf.getOutline();

/** A goal has a name, or says its page by a number or by the object of the page. */
async function findPage(
  pdf: PDFDocumentProxy,
  goal: OutlineEntry["dest"],
): Promise<number | undefined> {
  try {
    const place: unknown = typeof goal === "string" ? await pdf.getDestination(goal) : goal;
    const page: unknown = Array.isArray(place) ? place[0] : undefined;
    if (page === null || page === undefined) return undefined;
    const number = typeof page === "number" ? page : await pdf.getPageIndex(page as PageObject);
    return number >= 0 && number < pdf.numPages ? number : undefined;
  } catch {
    return undefined; // a goal that the file does not have
  }
}

type PageObject = Parameters<PDFDocumentProxy["getPageIndex"]>[0];
