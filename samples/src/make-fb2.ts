// Makes an FB2 for a test: one XML file with a description, the text, and the pictures at its end.

/** A picture in an FB2. */
export interface Fb2Picture {
  readonly bytes: Uint8Array;
  readonly mediaType: string;
}

/** What a made FB2 holds. What is left out is right. */
export interface Fb2Parts {
  /** What stands in `<title-info>`. */
  readonly info?: string;
  /** What stands behind the description and before the pictures: one body or more. */
  readonly bodies?: string;
  /** By their id. */
  readonly pictures?: Readonly<Record<string, Fb2Picture>>;
}

/** So long is a line of base64, as most programs write it. */
const LINE = /.{1,76}/g;

/** Writes a small book. Encode it with a `TextEncoder`: it says that it is in UTF-8. */
export function makeFb2({
  info = "<book-title>The sea</book-title>",
  bodies = "<body><section><p>Once there was a sea.</p></section></body>",
  pictures = {},
}: Fb2Parts = {}): string {
  const binaries = Object.entries(pictures).map(([id, { bytes, mediaType }]) => {
    const lines = Buffer.from(bytes).toString("base64").replaceAll(LINE, "$&\n");
    return `<binary id="${id}" content-type="${mediaType}">${lines}</binary>\n`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
<description><title-info>${info}</title-info></description>
${bodies}
${binaries.join("")}</FictionBook>
`;
}
