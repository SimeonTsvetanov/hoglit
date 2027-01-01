// Makes a web page as a browser saves it in one file (MHTML).
import { Buffer } from "node:buffer";

/** What a saved page is made of. */
export interface SavedPageParts {
  /** The page, in HTML. */
  readonly html: string;
  /** The files that lie beside it, by their addresses on the web. */
  readonly files?: Readonly<Record<string, { readonly type: string; readonly bytes: Uint8Array }>>;
  /** Where the page was on the web. */
  readonly address?: string;
}

/** Returns the file. Its page is written as browsers write it: each letter outside of English as its bytes, in lines cut at 76 signs. */
export function makeMhtml({
  html,
  files = {},
  address = "http://sea.example/book/index.html",
}: SavedPageParts): Uint8Array<ArrayBuffer> {
  const boundary = "----MultipartBoundary--sea----";
  const parts = [
    `Content-Type: text/html\r\nContent-Transfer-Encoding: quoted-printable\r\nContent-Location: ${address}\r\n\r\n${quote(html)}`,
    ...Object.entries(files).map(([name, { type, bytes }]) => {
      const lines = Buffer.from(bytes).toString("base64").replaceAll(/.{76}/g, "$&\r\n");
      return `Content-Type: ${type}\r\nContent-Transfer-Encoding: base64\r\nContent-Location: ${name}\r\n\r\n${lines}`;
    }),
  ];
  const head = `From: <Saved by Blink>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related;\r\n\ttype="text/html";\r\n\tboundary="${boundary}"\r\n\r\n`;
  const body = parts.map((part) => `\r\n--${boundary}\r\n${part}`).join("");
  return new Uint8Array(Buffer.from(`${head}${body}\r\n--${boundary}--\r\n`, "latin1"));
}

/** Writes a text as quoted-printable. */
function quote(text: string): string {
  const signs = [...Buffer.from(text)].map((byte) =>
    byte >= 32 && byte < 127 && byte !== 61
      ? String.fromCharCode(byte)
      : `=${byte.toString(16).toUpperCase().padStart(2, "0")}`,
  );
  let line = 0;
  return signs
    .map((sign) => {
      line += sign.length;
      if (line <= 75) return sign;
      line = sign.length;
      return `=\r\n${sign}`;
    })
    .join("");
}
