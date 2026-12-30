// Draws a cover for a book that has none: its title and its author on one colour. A device without a cover to show draws a grey box.
import type { Picture, Publication } from "@app/core/contracts";
import type { PictureRules, Size } from "@app/core/convert";

const JPEG = "image/jpeg";
/** Dark enough for white letters, also on a screen of four greys. */
const GROUND = "#2f4a5c";
const LETTERS = "#ffffff";
/** Everything is measured in parts of the width, so that it looks the same on each screen. */
const EDGE = 0.1;
const LARGEST_TITLE = 0.13;
const SMALLEST_TITLE = 0.05;
const AUTHOR = 0.055;
const LINE_HEIGHT = 1.2;
/** How much higher than wide it is: most books are two by three, and players of sound have room for a square. */
const FORMS = { book: 1.5, square: 1 };
/** So much of the height the title may fill. */
const TITLE_ROOM = 0.55;

/** Draws the cover. `undefined` when the browser gives no canvas. */
export async function drawCover(
  { title, authors }: Pick<Publication, "title" | "authors">,
  { box, quality }: PictureRules,
  form: keyof typeof FORMS = "book",
): Promise<(Picture & { readonly size: Size }) | undefined> {
  const width = Math.min(box.width, Math.round(box.height / FORMS[form]));
  const size = { width, height: Math.round(width * FORMS[form]) };
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext("2d");
  if (context === null) return undefined;
  context.fillStyle = GROUND;
  context.fillRect(0, 0, size.width, size.height);
  context.strokeStyle = LETTERS;
  context.lineWidth = Math.max(1, width * 0.006);
  const frame = width * (EDGE / 2);
  context.strokeRect(frame, frame, size.width - 2 * frame, size.height - 2 * frame);
  context.fillStyle = LETTERS;
  context.textAlign = "center";
  context.textBaseline = "top";
  writeTitle(context, title, size);
  writeAuthor(context, authors.join(", "), size);
  const blob = await canvas.convertToBlob({ type: JPEG, quality });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mediaType: JPEG, size };
}

type Pen = OffscreenCanvasRenderingContext2D;

const fontOf = (weight: string, height: number): string =>
  `${weight} ${String(Math.round(height))}px Georgia, "Noto Serif", serif`;

function writeTitle(pen: Pen, title: string, { width, height }: Size): void {
  const room = { width: width * (1 - 2 * EDGE), height: height * TITLE_ROOM };
  let letter = width * LARGEST_TITLE;
  let lines: readonly string[] = [];
  for (; letter >= width * SMALLEST_TITLE; letter *= 0.9) {
    pen.font = fontOf("bold", letter);
    lines = breakLines(pen, title, room.width);
    const isWide = lines.some((line) => pen.measureText(line).width > room.width);
    if (!isWide && lines.length * letter * LINE_HEIGHT <= room.height) break;
  }
  const step = letter * LINE_HEIGHT;
  const shown = lines.slice(0, Math.floor(room.height / step));
  const top = height * 0.4 - (shown.length * step) / 2;
  for (const [index, line] of shown.entries()) {
    pen.fillText(line, width / 2, top + index * step, room.width);
  }
}

function writeAuthor(pen: Pen, author: string, { width, height }: Size): void {
  pen.font = fontOf("normal", width * AUTHOR);
  const [first = ""] = breakLines(pen, author, width * (1 - 2 * EDGE));
  pen.fillText(first, width / 2, height * 0.82, width * (1 - 2 * EDGE));
}

function breakLines(pen: Pen, text: string, width: number): readonly string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (line !== "" && pen.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return line === "" ? lines : [...lines, line];
}
