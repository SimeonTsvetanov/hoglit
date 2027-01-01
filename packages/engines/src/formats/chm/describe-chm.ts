// What a CHM says of itself, in the file "#SYSTEM": its title, its first page, its contents, and its language.
import { type Bytes, type Result } from "@app/core/contracts";
import { isDamage, languageOf, u16, u32 } from "@app/engines/books";
import type { ChmArchive } from "./open-chm.ts";

/** What the file says. What is missing is empty. */
export interface ChmDescription {
  /** In the old encoding of the book. */
  readonly title: Bytes;
  /** The path of the list of contents. */
  readonly contentsPath: string;
  /** The path of the page that is shown first. */
  readonly firstPath: string;
  readonly language: string | undefined;
  /** The encoding in which Windows wrote this language. Missing for those with Latin letters: many a book in Cyrillic was made on an English Windows. */
  readonly encoding: string | undefined;
}

/** The numbers of what is said. */
const [CONTENTS, FIRST_PAGE, TITLE, LANGUAGE] = [0, 2, 3, 4];
const NOTHING: Bytes = new Uint8Array();

/** Reads what a book says of itself. A damaged file of this kind keeps no book closed. */
export async function describeChm(archive: ChmArchive): Promise<Result<ChmDescription>> {
  const file = await archive.read("#SYSTEM");
  if (!file.ok && !isDamage(file.error)) return file;
  const said = readSystem(file.ok ? file.value : NOTHING);
  const locale = said.has(LANGUAGE) ? u32(said.get(LANGUAGE) ?? NOTHING, 0) : archive.language;
  const language = languageOf(locale);
  const pathOf = (code: number): string => latinOf(said.get(code) ?? NOTHING);
  const contents = pathOf(CONTENTS);
  return {
    ok: true,
    value: {
      title: said.get(TITLE) ?? NOTHING,
      // A book can be made without saying where its contents are; they still lie in it.
      contentsPath:
        contents === "" ? (archive.paths.find((path) => /\.hhc$/i.test(path)) ?? "") : contents,
      firstPath: pathOf(FIRST_PAGE),
      language,
      encoding: OLD_ENCODINGS.get(language ?? ""),
    },
  };
}

/** Behind the version stand the things that are said: a number, a length, and as many bytes. */
function readSystem(bytes: Bytes): ReadonlyMap<number, Bytes> {
  const said = new Map<number, Bytes>();
  for (let at = 4; at + 4 <= bytes.length; at += 4 + u16(bytes, at + 2)) {
    const value = bytes.subarray(at + 4, at + 4 + u16(bytes, at + 2));
    const code = u16(bytes, at);
    // A text ends with a byte 0.
    const end = value.indexOf(0);
    said.set(code, code === LANGUAGE || end < 0 ? value : value.subarray(0, end));
  }
  return said;
}

const latinOf = (bytes: Bytes): string => new TextDecoder("windows-1252").decode(bytes);

/** For each language that has letters of its own, how Windows wrote them. */
const OLD_ENCODINGS: ReadonlyMap<string, string> = new Map(
  (
    "windows-1251:bg,ru,uk,be,mk,sr windows-1250:cs,hu,pl,ro,hr,sk,sl,sq windows-1253:el windows-1254:tr " +
    "windows-1255:he windows-1256:ar,fa windows-1257:et,lv,lt windows-1258:vi windows-874:th gb18030:zh shift_jis:ja euc-kr:ko"
  )
    .split(" ")
    .map((line) => line.split(":"))
    .flatMap(([encoding = "", languages = ""]) =>
      languages.split(",").map((language) => [language, encoding] as const),
    ),
);
