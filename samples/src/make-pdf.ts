// A PDF, made as small as it can be: pages with lines of text, contents, and what the file says of itself.

/** What a PDF is made of. */
export interface PdfParts {
  /** For each page its lines, from the top. An empty line leaves the gap between two paragraphs. */
  readonly pages: readonly (readonly string[])[];
  readonly title?: string;
  readonly author?: string;
  readonly language?: string;
  /** Pages are counted from 0. */
  readonly contents?: readonly { readonly title: string; readonly page: number }[];
  /** Of each page, in points of 1/72 inch. Without it 300 by 400. */
  readonly size?: { readonly width: number; readonly height: number };
  readonly isRightToLeft?: boolean;
  /** Puts one more page at the end, which is a scan packed like a fax: a black band on white, from a quarter to the half of its width. */
  readonly hasScan?: boolean;
  /** The points of the scan from the top to the bottom, 32 without this. The file hardly grows with them. */
  readonly scanHeight?: number;
  /** So many bytes stand in the file that no page needs, as those of the pictures of other pages do. */
  readonly ballast?: number;
  /** Says that a password is needed, which nobody knows. */
  readonly isLocked?: boolean;
}

/** An object of the file. Where it names another one, "@name@" stands in it until the numbers are known. */
interface PdfObject {
  readonly name: string;
  readonly text: string;
}

const LETTER_SIZE = 12;
const LINE_STEP = 16;
const MARGIN = 30;
/** Codes below are those of ASCII. Each other letter of the book gets one of its own from here on. */
const FIRST_OWN_CODE = 128;
/** A password is asked for because these numbers fit none. */
const LOCK = `/Encrypt << /Filter /Standard /V 1 /R 2 /P -4 /O <${"11".repeat(32)}> /U <${"22".repeat(32)}> >> /ID [<00> <00>]`;

/** Makes one. */
export function makePdf(parts: PdfParts): Uint8Array<ArrayBuffer> {
  const { pages, contents = [], ballast = 0 } = parts;
  const letters = [...new Set(pages.flat().join(""))].filter((letter) => letter > "~");
  const objects = [
    ...describeFile(parts),
    describeFont(letters),
    ...pages.flatMap((lines, page) => writePage(lines, { ...parts, page, letters })),
    ...(parts.hasScan === true ? writeScan(parts) : []),
    ...contents.map((_, index) => writeContentsLine(contents, index)),
    ...(ballast > 0 ? [writeStream("ballast", "", "0".repeat(ballast))] : []),
  ];
  return writeFile(objects, parts.isLocked === true ? LOCK : "");
}

function describeFile(parts: PdfParts): readonly PdfObject[] {
  const { pages, contents = [], title = "", author = "", language, hasScan } = parts;
  const { width, height } = sizeOf(parts);
  const names = [
    ...pages.map((_, page) => `@page${String(page)}@`),
    ...(hasScan ? ["@scan@"] : []),
  ];
  const catalog = [
    "/Type /Catalog /Pages @pages@",
    contents.length > 0 ? "/Outlines @contents@" : "",
    language === undefined ? "" : `/Lang ${writeText(language)}`,
    parts.isRightToLeft === true ? "/ViewerPreferences << /Direction /R2L >>" : "",
  ];
  const [first, last] = [0, contents.length - 1].map((line) => `@line${String(line)}@`);
  const outlines = `/First ${String(first)} /Last ${String(last)} /Count ${String(contents.length)}`;
  return [
    { name: "catalog", text: `<< ${catalog.join(" ")} >>` },
    { name: "info", text: `<< /Title ${writeText(title)} /Author ${writeText(author)} >>` },
    {
      name: "pages",
      text:
        `<< /Type /Pages /Count ${String(names.length)} /Kids [${names.join(" ")}] ` +
        `/MediaBox [0 0 ${String(width)} ${String(height)}] /Resources << /Font << /F @font@ >> >> >>`,
    },
    ...(contents.length > 0
      ? [{ name: "contents", text: `<< /Type /Outlines ${outlines} >>` }]
      : []),
  ];
}

const sizeOf = ({ size = { width: 300, height: 400 } }: PdfParts) => size;

/** Letters that the file does not bring: every program knows this font, and the names say what each code stands for. */
function describeFont(letters: readonly string[]): PdfObject {
  const names = letters.map((letter) => `/uni${toHex(letter.charCodeAt(0), 4)}`).join(" ");
  const encoding = `<< /Differences [${String(FIRST_OWN_CODE)} ${names}] >>`;
  const last = FIRST_OWN_CODE + letters.length;
  const widths = `/FirstChar 0 /LastChar ${String(last)} /Widths [${"500 ".repeat(last + 1)}]`;
  const about =
    "<< /Type /FontDescriptor /FontName /Times-Roman /Flags 32 /FontBBox [0 -200 1000 800] /ItalicAngle 0 " +
    "/Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>";
  return {
    name: "font",
    text: `<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding ${encoding} ${widths} /FontDescriptor ${about} >>`,
  };
}

function writePage(
  lines: readonly string[],
  parts: PdfParts & { readonly page: number; readonly letters: readonly string[] },
): readonly PdfObject[] {
  const { page, letters } = parts;
  const { height } = sizeOf(parts);
  const codeOf = (letter: string): number => {
    const own = letters.indexOf(letter);
    return own < 0 ? letter.charCodeAt(0) : FIRST_OWN_CODE + own;
  };
  const drawn = lines.map((line, index) => {
    const codes = Array.from(line, (letter) => toHex(codeOf(letter), 2)).join("");
    const bottom = height - MARGIN - index * LINE_STEP;
    return line === "" ? "" : `1 0 0 1 ${String(MARGIN)} ${String(bottom)} Tm <${codes}> Tj`;
  });
  const text = `text${String(page)}`;
  return [
    { name: `page${String(page)}`, text: `<< /Type /Page /Parent @pages@ /Contents @${text}@ >>` },
    writeStream(text, "", `BT /F ${String(LETTER_SIZE)} Tf\n${drawn.join("\n")}\nET`),
  ];
}

/**
 * The scan has 32 points across, and as many down. Its first line says "8 white, 8 black, and white to the end"; each other one says three
 * times "as in the line above", which is a single bit.
 */
function writeScan(parts: PdfParts): readonly PdfObject[] {
  const { width, height } = sizeOf(parts);
  const { scanHeight = 32 } = parts;
  const bits = `001100110001011${"111".repeat(scanHeight - 1)}`;
  const rows = String(scanHeight);
  const bytes = bits.match(/.{1,8}/g) ?? [];
  const codes = bytes.map((byte) => toHex(Number.parseInt(byte.padEnd(8, "0"), 2), 2)).join("");
  const picture =
    `/Type /XObject /Subtype /Image /Width 32 /Height ${rows} /BitsPerComponent 1 /ColorSpace /DeviceGray ` +
    `/Filter [/ASCIIHexDecode /CCITTFaxDecode] /DecodeParms [null << /K -1 /Columns 32 /Rows ${rows} >>]`;
  const resources = "/Resources << /XObject << /S @picture@ >> >>";
  return [
    { name: "scan", text: `<< /Type /Page /Parent @pages@ ${resources} /Contents @drawing@ >>` },
    writeStream("drawing", "", `q ${String(width)} 0 0 ${String(height)} 0 0 cm /S Do Q`),
    writeStream("picture", picture, `${codes}>`),
  ];
}

function writeContentsLine(contents: NonNullable<PdfParts["contents"]>, index: number): PdfObject {
  const { title = "", page = 0 } = contents[index] ?? {};
  const next = index + 1 < contents.length ? `/Next @line${String(index + 1)}@` : "";
  const before = index > 0 ? `/Prev @line${String(index - 1)}@` : "";
  const goal = `/Dest [@page${String(page)}@ /Fit]`;
  return {
    name: `line${String(index)}`,
    text: `<< /Title ${writeText(title)} /Parent @contents@ ${next} ${before} ${goal} >>`,
  };
}

const writeStream = (name: string, about: string, content: string): PdfObject => ({
  name,
  text: `<< ${about} /Length ${String(content.length)} >>\nstream\n${content}\nendstream`,
});

/** Writes the objects one after another, and behind them the table that says where each begins. */
function writeFile(objects: readonly PdfObject[], lock: string): Uint8Array<ArrayBuffer> {
  const numbers = new Map(objects.map(({ name }, index) => [name, String(index + 1)]));
  const refer = (text: string): string =>
    text.replace(/@(\w+)@/g, (_, name: string) => {
      const number = numbers.get(name);
      if (number === undefined) throw new Error(`The PDF has no object "${name}".`);
      return `${number} 0 R`;
    });
  let file = "%PDF-1.7\n";
  const places = objects.map(({ text }, index) => {
    const place = file.length;
    file += `${String(index + 1)} 0 obj\n${refer(text)}\nendobj\n`;
    return `${String(place).padStart(10, "0")} 00000 n \n`;
  });
  const count = String(objects.length + 1);
  const table = `xref\n0 ${count}\n0000000000 65535 f \n${places.join("")}`;
  const about = refer(`/Size ${count} /Root @catalog@ /Info @info@ ${lock}`);
  const end = `trailer\n<< ${about} >>\nstartxref\n${String(file.length)}\n%%EOF\n`;
  return new TextEncoder().encode(file + table + end); // only ASCII, so a letter is a byte
}

/** Any letters, as a PDF writes them in its descriptions: two bytes for each, behind a mark. */
const writeText = (text: string): string =>
  `<FEFF${Array.from(text, (letter) => toHex(letter.charCodeAt(0), 4)).join("")}>`;

const toHex = (number: number, digits: number): string =>
  number.toString(16).toUpperCase().padStart(digits, "0");
