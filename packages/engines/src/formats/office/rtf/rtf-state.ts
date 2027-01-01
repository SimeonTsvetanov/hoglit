// What holds inside a group of an RTF. A group begins with everything that holds around it, and what is changed in it ends with it.
import type { Mark } from "../pieces.ts";
import type { StoryParagraph } from "../story.ts";

/** Where the letters of a group go. */
export type Destination =
  | "text"
  /** Nowhere: they are for programs, or for the edge of a printed page. */
  | "nowhere"
  /** Into the look of a drawn shape, where nothing but a picture counts. */
  | "shape"
  | "label"
  | "fonts"
  | "styles"
  | "title"
  | "author"
  | "place"
  | "program"
  | "picture";

/** What holds in one group. */
export interface GroupState {
  readonly destination: Destination;
  /** The letters that a group collects for itself: a name, an address, a program. */
  collected: string;
  marks: ReadonlySet<Mark>;
  isHidden: boolean;
  /** The encoding of its letters. */
  page: number;
  /** How many signs behind a letter in Unicode stand in for it. */
  standIns: number;
  paragraph: StoryParagraph;
  /** The number of the style that a group in the list of styles describes. */
  style: number | undefined;
  /** The program of the field around it, such as a link. */
  program: string;
  /** The place to which its letters lead. */
  goal: string | undefined;
}

/** What a paragraph has when nothing is said of it. */
export const USUAL_PARAGRAPH: StoryParagraph = { isInTable: false, depth: 0 };

/** The state in front of the first group. */
export const makeFirstState = (page: number): GroupState => ({
  destination: "text",
  collected: "",
  marks: new Set(),
  isHidden: false,
  page,
  standIns: 1,
  paragraph: USUAL_PARAGRAPH,
  style: undefined,
  program: "",
  goal: undefined,
});

/** Where the letters go in a group that begins with this word. Every other word leaves them where they went. */
export const DESTINATIONS: ReadonlyMap<string, Destination> = new Map([
  ["fonttbl", "fonts"],
  ["stylesheet", "styles"],
  ["title", "title"],
  ["author", "author"],
  ["bkmkstart", "place"],
  ["fldinst", "program"],
  ["pict", "picture"],
  ["listtext", "label"],
  ["pntext", "label"],
  ["sp", "shape"],
  // A shape is written twice, the second time for old programs, and so are its pictures.
  ...(
    "nonshppict shprslt colortbl info header headerl headerr headerf footer footerl footerr footerf ftnsep ftnsepc " +
    "aftnsep aftnsepc xe tc rxe txe atnid atnauthor annotation bkmkend filetbl listtable listoverridetable revtbl " +
    "upr objdata objclass datafield template pn themedata datastore"
  )
    .split(" ")
    .map((word) => [word, "nowhere"] as const),
]);

/** Groups that say "leave me out if you do not know me", and that are known here. */
export const KNOWN_ANYWAY: ReadonlySet<string> = new Set([
  "bkmkstart",
  "footnote",
  "fldinst",
  "shppict",
  "shpinst",
  "listtext",
  "pntext",
  "ud",
]);
