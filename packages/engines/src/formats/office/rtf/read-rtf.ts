// Reads an RTF, the old way to carry a text from one program to another: letters with words between them that say how they look.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import {
  type Content,
  failTooLarge,
  makeElement,
  MOST_TEXT_BYTES,
  type WrittenNote,
} from "@app/engines/books";
import { goalOfField } from "../field-link.ts";
import { createNoteMarks } from "../note-marks.ts";
import { authorsIn, type OfficeText, titleIn } from "../office-text.ts";
import { markPlace } from "../paragraphs.ts";
import { applyWord } from "./apply-word.ts";
import { RtfFonts } from "./rtf-fonts.ts";
import { decodePage, LETTER_WORDS, USUAL_PAGE } from "./rtf-letters.ts";
import { languageOf } from "./rtf-languages.ts";
import { createRtfPictures, type RtfPicture } from "./rtf-pictures.ts";
import { DESTINATIONS, type GroupState, KNOWN_ANYWAY, makeFirstState } from "./rtf-state.ts";
import { Story } from "./rtf-story.ts";
import { readTokens, type RtfToken } from "./rtf-tokens.ts";

/** Reads the document in the bytes of a file. Its pictures are read again from the file. */
export function readRtf(bytes: Bytes, file: BookFile): Result<OfficeText> {
  const reader = new RtfReader(bytes);
  for (const token of readTokens(bytes)) reader.take(token);
  const { blocks, notes, title, authors, language, pictures } = reader.finish();
  const letters = pictures.reduce((left, { from, to }) => left - (to - from), bytes.length);
  if (letters > MOST_TEXT_BYTES) return failTooLarge(`Its text has ${String(letters)} bytes.`);
  const text = {
    format: "rtf",
    title: titleIn(title),
    authors: authorsIn(authors),
    language,
    blocks,
    notes,
  };
  return { ok: true, value: { text, pictures: createRtfPictures(file, pictures) } };
}

/** Files nest their groups some ten deep. A wrong one could nest them without an end. */
const MOST_GROUPS = 1000;
/** A picture smaller than this, in letters, is a line or a dot that some program drew. */
const LEAST_PICTURE = 64;

/** What was found in a document. */
interface FoundText {
  readonly blocks: Content;
  readonly notes: ReadonlyMap<string, WrittenNote>;
  readonly title: string;
  readonly authors: string;
  readonly language: string | undefined;
  readonly pictures: readonly RtfPicture[];
}

/** Takes the signs of a file one after another. */
class RtfReader {
  readonly #bytes: Bytes;
  #state: GroupState = makeFirstState(USUAL_PAGE);
  readonly #around: GroupState[] = [];
  /** The text, and in it the notes and boxes that are open, each with the number of groups around it. */
  readonly #stories: { readonly story: Story; readonly depth: number; readonly isNote: boolean }[] =
    [{ story: new Story(), depth: -1, isNote: false }];
  /** Letters in an old encoding, until their run ends: some alphabets have two bytes for one letter. */
  #codes: number[] = [];
  /** So many signs still stand in for a letter that was there in Unicode. */
  #left = 0;
  /** Whether the group begins with the sign for "leave me out if you do not know me". */
  #isOptional = false;
  readonly #fonts = new RtfFonts();
  readonly #styles = new Map<number, string>();
  readonly #pictures: RtfPicture[] = [];
  #picture: RtfPicture | undefined;
  #title = "";
  #authors = "";
  #language: string | undefined;
  #written: Content = [];
  readonly #notes = createNoteMarks(() => this.#written);
  #noteCount = 0;

  constructor(bytes: Bytes) {
    this.#bytes = bytes;
  }

  take(token: RtfToken): void {
    if (token.kind === "code") {
      if (this.#left > 0) this.#left -= 1;
      else this.#codes.push(token.byte);
      return;
    }
    if (token.kind === "letters") {
      this.#takeLetters(token);
      return;
    }
    this.#writeCodes();
    if (token.kind === "open") this.#open();
    else if (token.kind === "close") this.#close();
    else if (token.kind === "binary") this.#growPicture(token.from, token.to, true);
    else this.#takeWord(token.name, token.number);
    if (token.kind !== "word") this.#left = 0;
  }

  finish(): FoundText {
    this.#writeCodes();
    while (this.#around.length > 0) this.#close();
    const blocks = this.#story.finish(this.#state.paragraph);
    const [title, authors] = [this.#title, this.#authors];
    const [language, pictures] = [this.#language, this.#pictures];
    return { blocks, notes: this.#notes.notes, title, authors, language, pictures };
  }

  get #story(): Story {
    const open = this.#stories.at(-1);
    if (open === undefined) throw new Error("The text itself is never closed.");
    return open.story;
  }

  #takeLetters({ from, to }: { readonly from: number; readonly to: number }): void {
    if (this.#state.destination === "picture") {
      this.#growPicture(from, to, false);
      return;
    }
    const start = Math.min(to, from + this.#left);
    this.#left -= start - from;
    for (let at = start; at < to; at += 1) this.#codes.push(this.#bytes[at] ?? 0);
  }

  #writeCodes(): void {
    if (this.#codes.length === 0) return;
    const text = decodePage(Uint8Array.from(this.#codes), this.#state.page);
    this.#codes = [];
    this.#write(text);
  }

  #write(text: string): void {
    const state = this.#state;
    if (state.destination === "text") {
      if (!state.isHidden) this.#story.add({ node: text, marks: state.marks, goal: state.goal });
    } else if (state.destination === "label") this.#story.addToLabel(text);
    else if (state.destination !== "nowhere") state.collected += text;
  }

  #open(): void {
    if (this.#around.length < MOST_GROUPS) this.#around.push(this.#state);
    this.#state = { ...this.#state, collected: "", style: undefined };
    this.#isOptional = false;
  }

  #close(): void {
    const closed = this.#state;
    const around = this.#around.pop();
    if (around === undefined) return; // one brace too many
    this.#endPicture(closed, around);
    this.#endStory(this.#around.length, closed);
    this.#state = around;
    const { destination, collected } = closed;
    if (destination === around.destination && destination !== "styles") {
      around.collected += collected;
    } else if (destination === "title") this.#title = collected;
    else if (destination === "author") this.#authors = collected;
    else if (destination === "program") around.program += collected;
    else if (destination === "place") {
      this.#story.add({ node: markPlace(collected.trim()), marks: new Set() });
    } else if (destination === "styles" && collected !== "") {
      this.#styles.set(closed.style ?? 0, collected.replace(/;.*$/s, "").trim());
    }
  }

  #takeWord(name: string, number: number | undefined): void {
    const state = this.#state;
    if (name === "*") {
      this.#isOptional = true;
      return;
    }
    const isOptional = this.#isOptional;
    this.#isOptional = false;
    if (name === "u") {
      this.#write(String.fromCharCode((number ?? 0) & 0xffff));
      this.#left = state.standIns;
      return;
    }
    if (this.#left > 0) {
      this.#left -= 1;
      return;
    }
    const letter = LETTER_WORDS.get(name);
    if (letter !== undefined) this.#write(letter);
    else if (isOptional && !KNOWN_ANYWAY.has(name) && !DESTINATIONS.has(name)) {
      this.#send("nowhere");
    } else if (DESTINATIONS.has(name)) this.#send(DESTINATIONS.get(name) ?? "nowhere");
    else if (name === "ud") this.#sendAsAround();
    else if (name === "footnote" || name === "shptxt") this.#openStory(name === "footnote");
    else if (name === "fldrslt") {
      state.goal = goalOfField(this.#around.at(-1)?.program ?? "") ?? state.goal;
    } else if (!this.#takeFont(name, number) && !this.#endBlock(name)) {
      applyWord(state, name, number, this.#styles);
    }
  }

  /** What stands in a group that goes nowhere goes nowhere too, but for a picture in the look of a shape. */
  #send(destination: GroupState["destination"]): void {
    const now = this.#state.destination;
    if (now === "nowhere" && !INFO.has(destination)) return;
    if (now === "shape" && destination !== "picture") return;
    this.#state = { ...this.#state, destination };
  }

  /** The same words twice: in an old encoding, which goes nowhere, and in Unicode, which goes where both stand. */
  #sendAsAround(): void {
    const destination = this.#around.at(-2)?.destination ?? "text";
    this.#state = { ...this.#state, destination };
  }

  /** Takes a word that changes how the letters are read. */
  #takeFont(name: string, number = 0): boolean {
    const state = this.#state;
    if (name === "f" && state.destination !== "fonts") state.page = this.#fonts.pageAt(number);
    else if (name === "deflang") this.#language = languageOf(number);
    else if (name === "plain") {
      [state.marks, state.isHidden, state.page] = [new Set(), false, this.#fonts.usualPage];
    } else if (this.#fonts.take(name, number)) {
      if (name === "ansicpg") state.page = number;
    } else return false;
    return true;
  }

  #endBlock(name: string): boolean {
    const { destination, paragraph } = this.#state;
    const isText = destination === "text";
    if (
      name === "par" ||
      name === "sect" ||
      name === "\n" ||
      name === "\r" ||
      name === "nestcell"
    ) {
      if (isText) this.#story.endParagraph(paragraph);
    } else if (name === "cell") {
      if (isText) this.#story.endCell(paragraph);
    } else if (name === "row") {
      if (isText) this.#story.endRow();
    } else if (name === "line") {
      if (isText) this.#story.add({ node: makeElement("br"), marks: new Set() });
    } else return false;
    return true;
  }

  #openStory(isNote: boolean): void {
    if (this.#state.destination !== "text") return;
    this.#stories.push({ story: new Story(), depth: this.#around.length - 1, isNote });
  }

  #endStory(depth: number, closed: GroupState): void {
    const open = this.#stories.at(-1);
    if (open?.depth !== depth) return;
    this.#stories.pop();
    this.#written = open.story.finish(closed.paragraph);
    if (!open.isNote) {
      this.#story.putBeside(this.#written);
      return;
    }
    this.#noteCount += 1;
    const mark = this.#notes.ask(String(this.#noteCount));
    if (mark !== undefined) this.#story.add({ node: mark, marks: new Set() });
  }

  #growPicture(from: number, to: number, isBinary: boolean): void {
    if (this.#state.destination !== "picture") return;
    this.#picture = {
      from: this.#picture?.from ?? from,
      to,
      isBinary: this.#picture?.isBinary ?? isBinary,
    };
  }

  #endPicture(closed: GroupState, around: GroupState): void {
    if (closed.destination !== "picture" || around.destination === "picture") return;
    const picture = this.#picture;
    this.#picture = undefined;
    if (picture === undefined || picture.to - picture.from < LEAST_PICTURE) return;
    if (!isShown(this.#bytes, picture)) return;
    const address = String(this.#pictures.push(picture) - 1);
    this.#story.add({ node: makeElement("img", { src: address, alt: "" }), marks: new Set() });
  }
}

const INFO: ReadonlySet<string> = new Set(["title", "author"]);

/** A picture that a browser can draw: PNG, JPEG or GIF. Old files hold drawings of Windows, which it cannot. */
function isShown(bytes: Bytes, { from, isBinary }: RtfPicture): boolean {
  const beginning = String.fromCharCode(...bytes.subarray(from, from + 8));
  return isBinary
    ? /^(?:\x89PNG|\xff\xd8\xff|GIF8)/.test(beginning)
    : /^(?:89504e47|ffd8ff|47494638)/i.test(beginning);
}
