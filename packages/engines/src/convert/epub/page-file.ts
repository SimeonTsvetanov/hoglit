// One chapter of an EPUB as a file: the few lines around its text that every reader of XHTML asks for.
import type { BookElement } from "../tree/node.ts";
import { type AddressWriters, escapeXml, writeXhtml } from "../tree/write-xhtml.ts";

/** What stands around and in a chapter. */
export interface Page {
  readonly title: string;
  readonly language: string;
  /** The addresses of its style sheets. */
  readonly styles: readonly string[];
  readonly body: BookElement;
  /** More for the head, such as what only a Kobo asks for. */
  readonly head?: string | undefined;
}

/** Writes a chapter. */
export function writePage(
  { title, language, styles, body, head = "" }: Page,
  addresses: AddressWriters,
): string {
  const links = styles.map((href) => `<link rel="stylesheet" type="text/css" href="${href}"/>`);
  // Both say UTF-8, because the converter of one large store asks for the first line and others for the second.
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE html>`,
    `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${language}" xml:lang="${language}">`,
    `<head><meta charset="UTF-8"/><title>${escapeXml(title)}</title>${links.join("")}${head}</head>`,
    `${writeXhtml([body], addresses)}</html>`,
  ].join("\n");
}
