// The parts of a web page that a browser saved in one file (MHTML): the page, its pictures and its style sheets, one after another, as in
// a letter with attachments. Before each part stand lines that say what it is.
import { type Bytes, charactersOf } from "@app/core/contracts";

/** A part of the file. */
export interface SavedPart {
  /** Such as "text/html", in small letters. */
  readonly type: string;
  /** The encoding of a text, when the file says it. */
  readonly charset: string | undefined;
  /** Where it was on the web, or the name by which the page calls it, with "cid:" before it. */
  readonly addresses: readonly string[];
  /** Its bytes, unpacked. */
  readonly read: () => Bytes;
}

/** So deep parts may lie in other parts, and so many a file may have. */
const [MOST_DEPTH, MOST_PARTS] = [4, 20_000];

/** Lists the parts of a file. */
export function readParts(file: Bytes): readonly SavedPart[] {
  const parts: SavedPart[] = [];
  addParts(charactersOf(file), parts, 0);
  return parts;
}

function addParts(written: string, parts: SavedPart[], depth: number): void {
  const { headers, body } = splitHead(written);
  const type = headers.get("content-type") ?? "";
  const boundary = parameterOf(type, "boundary");
  if (/^multipart\//i.test(type) && boundary !== undefined) {
    if (depth >= MOST_DEPTH) return;
    for (const part of splitAt(body, `--${boundary}`)) {
      if (parts.length >= MOST_PARTS) return;
      addParts(part, parts, depth + 1);
    }
    return;
  }
  const encoding = headers.get("content-transfer-encoding")?.trim().toLowerCase() ?? "";
  const id = headers.get("content-id")?.replace(/^\s*<|>\s*$/g, "");
  const location = headers.get("content-location")?.replace(/\s+/g, "");
  parts.push({
    type: type.split(";")[0]?.trim().toLowerCase() ?? "",
    charset: parameterOf(type, "charset"),
    addresses: [location, id === undefined ? undefined : `cid:${id}`].filter(
      (address) => address !== undefined,
    ),
    read: () => unpack(body, encoding),
  });
}

/** The lines before the first empty one: a name, a colon and a value, which goes on in every line that begins with a space. */
function splitHead(written: string): { headers: ReadonlyMap<string, string>; body: string } {
  const begin = written.search(/\S/);
  const end = /\r?\n\r?\n/g;
  end.lastIndex = Math.max(0, begin);
  const gap = end.exec(written);
  const head = written.slice(Math.max(0, begin), gap?.index).replace(/\r?\n[ \t]+/g, " ");
  const headers = new Map<string, string>();
  for (const line of head.split(/\r?\n/)) {
    const [, name = "", value = ""] = /^([\w-]+):[ \t]*(.*)$/.exec(line) ?? [];
    if (name !== "" && !headers.has(name.toLowerCase())) headers.set(name.toLowerCase(), value);
  }
  return { headers, body: gap === null ? "" : written.slice(end.lastIndex) };
}

function parameterOf(value: string, name: string): string | undefined {
  const [, quoted, plain] =
    new RegExp(String.raw`;\s*${name}\s*=\s*(?:"([^"]*)"|([^\s;]+))`, "i").exec(value) ?? [];
  return quoted ?? plain;
}

/** What stands between the lines with the boundary. Before the first one and behind the last one is nothing to read. */
function splitAt(body: string, boundary: string): readonly string[] {
  const parts: string[] = [];
  let begin = -1;
  let at = body.startsWith(boundary) ? 0 : body.indexOf(`\n${boundary}`);
  while (at >= 0) {
    if (begin >= 0) parts.push(body.slice(begin, at).replace(/\r$/, ""));
    const behind = at + boundary.length + (at === 0 && body.startsWith(boundary) ? 0 : 1);
    if (body.startsWith("--", behind)) return parts;
    begin = behind;
    at = body.indexOf(`\n${boundary}`, behind);
  }
  if (begin >= 0) parts.push(body.slice(begin)); // a file that is cut short
  return parts;
}

function unpack(body: string, encoding: string): Bytes {
  if (encoding === "base64") return toBytes(decodeBase64(body));
  return toBytes(encoding === "quoted-printable" ? decodeQuoted(body) : body);
}

/** Letters that are none are left out, and so is the rest of a part that is cut short. */
function decodeBase64(body: string): string {
  const letters = body.replace(/[^A-Za-z0-9+/]/g, "");
  return atob(letters.slice(0, letters.length - (letters.length % 4 === 1 ? 1 : 0)));
}

/** "=" at the end of a line joins it to the next one, and "=C3" is a byte. */
function decodeQuoted(body: string): string {
  return body
    .replace(/=[ \t]*\r?\n/g, "")
    .replace(/=([\da-f]{2})/gi, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    );
}

const toBytes = (characters: string): Bytes =>
  Uint8Array.from(characters, (character) => character.charCodeAt(0));
