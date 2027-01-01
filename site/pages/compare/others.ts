// The other apps that the website compares itself with, and where their facts were read. What a page of the store does not say is
// never guessed: the texts say "not stated" there. Read all of them again before a change, and change the day with them.

/** The day on which the pages below were read. */
export const READ_ON = "2027-01-01";

/** What the table compares, row by row: only what this app does better, or as well as the best of them (docs/DECISIONS.md, 2027-01-01). */
export const ROW_IDS = [
  "formats",
  "ownAudio",
  "companion",
  "voices",
  "converter",
  "where",
  "ads",
  "price",
] as const;

/** One of its rows. */
export type RowId = (typeof ROW_IDS)[number];

/** An app in the store. */
interface OtherApp {
  readonly name: string;
  readonly address: `https://play.google.com/store/apps/details?id=${string}`;
}

const inStore = (id: string): OtherApp["address"] =>
  `https://play.google.com/store/apps/details?id=${id}`;

/** The large ones, each a column of the table. */
export const OTHERS = {
  readera: { name: "ReadEra", address: inStore("org.readera") },
  moon: { name: "Moon+ Reader", address: inStore("com.flyersoft.moonreader") },
  smart: {
    name: "Smart AudioBook Player",
    address: inStore("ak.alizandro.smartaudiobookplayer"),
  },
  kindle: { name: "Amazon Kindle", address: inStore("com.amazon.kindle") },
} as const satisfies Readonly<Record<string, OtherApp>>;

/** One of the large ones. */
export type OtherId = keyof typeof OTHERS;

/** The ones that have a companion too. */
export const PET_APPS = {
  readix: { name: "Readix", address: inStore("de.readix.app") },
  meow: { name: "MeowReads", address: inStore("com.openshelf.app") },
  epup: { name: "Epup", address: inStore("com.hariesramdhani.epup") },
  crit: { name: "Crit Media", address: inStore("media.crit.app") },
} as const satisfies Readonly<Record<string, OtherApp>>;

/** One of these. */
export type PetAppId = keyof typeof PET_APPS;
