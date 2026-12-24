// The letter about a problem: what stands in it, and the address that opens the reader's own mail program with it.

/** Where the letters go. The same as `hello` in app.config.ts, which the app itself does not carry: app/test checks it. */
export const REPORT_ADDRESS = "hello@hoglit.com";

/** The lines of a letter, in the language of the reader. */
interface ReportLines {
  /** What the reader fills in. */
  readonly happened: string;
  /** What we need to know. No book, no place and no number of the reader is among it. */
  readonly facts: readonly string[];
}

/** Writes the text of the letter, with room for what happened. */
export function writeReport({ happened, facts }: ReportLines): string {
  return [happened, "", "", ...facts].join("\n");
}

/** Makes the address of a letter. The mail program asks before it sends anything. */
export function letterTo(subject: string, text: string): string {
  // A line in an address is CR and LF (RFC 6068, section 5).
  const body = encodeURIComponent(text.replaceAll("\n", "\r\n"));
  return `mailto:${REPORT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${body}`;
}
