// What the settings of a DOC mean for a reader: the looks of letters and the kinds of paragraphs, out of a style and what differs from it.
import type { Bytes } from "@app/core/contracts";
import type { ParagraphLook } from "../paragraphs.ts";
import type { Mark } from "../pieces.ts";
import { readSettings, SETTING } from "./doc-settings.ts";

/** How letters look, and what else is said of them. */
export interface LetterLook {
  readonly marks: ReadonlySet<Mark>;
  /** Hidden by the writer, or deleted while Word kept a list of the changes. */
  readonly isHidden: boolean;
  /** The number of the language in Windows, or 0. */
  readonly language: number;
  /** Where in the stream "Data" the picture of this letter stands. */
  readonly picture: number | undefined;
  /** Whether the letter is one of a font of signs, which only that font can show. */
  readonly isSign: boolean;
  /** The number of a style for letters, or 0. */
  readonly style: number;
}

/** What is said of a paragraph. */
export interface DocParagraph extends ParagraphLook {
  readonly isInTable: boolean;
  /** Whether it only ends a row, and has no text. */
  readonly endsRow: boolean;
  /** Whether it ends a cell, or a row, of a table that stands in a cell. */
  readonly endsInnerCell: boolean;
  readonly endsInnerRow: boolean;
  /** The list to which it belongs, counted from 1, and how deep it stands in it. */
  readonly list: number;
  readonly depth: number;
  readonly isContents: boolean;
}

/** Letters about which nothing is said. */
export const PLAIN_LETTERS: LetterLook = {
  marks: new Set(),
  isHidden: false,
  language: 0,
  picture: undefined,
  isSign: false,
  style: 0,
};

/** A paragraph about which nothing is said. */
export const PLAIN_PARAGRAPH: DocParagraph = {
  isInTable: false,
  endsRow: false,
  endsInnerCell: false,
  endsInnerRow: false,
  list: 0,
  depth: 0,
  isContents: false,
};

const SWITCHES: ReadonlyMap<number, Mark> = new Map<number, Mark>([
  [SETTING.letterBold, "b"],
  [SETTING.letterItalic, "i"],
  [SETTING.letterStruck, "s"],
  [SETTING.letterStruckTwice, "s"],
]);
/** Letters above the line have the value 1, and those below it 2. */
const [ABOVE, BELOW] = [1, 2];

/** Puts settings of letters over a look, which is that of their style. */
export function applyToLetters(look: LetterLook, settings: Bytes): LetterLook {
  const marks = new Set(look.marks);
  const changed: { -readonly [Key in keyof LetterLook]: LetterLook[Key] } = { ...look, marks };
  for (const { name, value } of readSettings(settings)) {
    const mark = SWITCHES.get(name);
    if (mark !== undefined) turn(marks, mark, isOn(value, look.marks.has(mark)));
    else if (name === SETTING.letterUnderlined) turn(marks, "u", value !== 0);
    else if (name === SETTING.letterRaised) {
      turn(marks, "sup", value === ABOVE);
      turn(marks, "sub", value === BELOW);
    } else if (name === SETTING.letterHidden) changed.isHidden = isOn(value, look.isHidden);
    else if (name === SETTING.letterDeleted) changed.isHidden ||= value === 1;
    else if (name === SETTING.letterLanguage || name === SETTING.letterLanguageLater) {
      changed.language = value;
    } else if (name === SETTING.letterStyle) changed.style = value;
    else if (name === SETTING.letterPicture) changed.picture = value;
    else if (name === SETTING.letterIsData && value === 1) changed.isHidden = true;
    else if (name === SETTING.letterSign) changed.isSign = true;
  }
  return changed;
}

/** 0 and 1 say it, 128 says "as the style", and 129 "not as the style". */
function isOn(value: number, inStyle: boolean): boolean {
  if (value === 0x80) return inStyle;
  return value === 0x81 ? !inStyle : value === 1;
}

function turn(marks: Set<Mark>, mark: Mark, isNowOn: boolean): void {
  if (isNowOn) marks.add(mark);
  else marks.delete(mark);
}

/** A level of the outline from here on says that the paragraph is a text. */
const NO_LEVEL = 9;
const SIDES: readonly ParagraphLook["align"][] = [undefined, "center", "right"];

/** Puts settings of a paragraph over those of its style. */
export function applyToParagraph(paragraph: DocParagraph, settings: Bytes): DocParagraph {
  const changed: { -readonly [Key in keyof DocParagraph]: DocParagraph[Key] } = { ...paragraph };
  for (const { name, value } of readSettings(settings)) {
    if (name === SETTING.paragraphSide || name === SETTING.paragraphSideOld) {
      changed.align = SIDES[value];
    } else if (name === SETTING.paragraphList) changed.list = value;
    else if (name === SETTING.paragraphDepth) changed.depth = Math.min(value, NO_LEVEL - 1);
    else if (name === SETTING.paragraphOutline) {
      // The title of a book stays one, whatever its level in the outline.
      if (value < NO_LEVEL) changed.level ??= value + 1;
    } else if (name === SETTING.paragraphInTable) changed.isInTable = value !== 0;
    else if (name === SETTING.paragraphEndsRow) changed.endsRow = value !== 0;
    else if (name === SETTING.paragraphEndsInnerCell) changed.endsInnerCell = value !== 0;
    else if (name === SETTING.paragraphEndsInnerRow) changed.endsInnerRow = value !== 0;
  }
  return changed;
}
