// What the home page has to say in every language. The texts are beside this file, one file for each language; the store
// texts and llms.txt are made of the same sentences.
import type { Mailbox, Platform, PlatformId } from "../../../app.config.ts";

/** A question a visitor asks, and an answer that can be understood without the rest of the page. */
export interface Question {
  readonly question: string;
  readonly answer: string;
}

/** A heading and what stands under it. The pages for privacy and the terms are made of these. */
export interface Section {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

/** The cabins that the visitor passes, in this order. Each shows what the app can do in one field. */
export const CABIN_IDS = [
  "home",
  "library",
  "music",
  "galley",
  "guest",
  "chart",
  "garden",
  "lookout",
] as const;

/** One of them: the same names as the cabins of the ship in the app. */
export type CabinId = (typeof CABIN_IDS)[number];

/** What is told in a cabin. */
export interface CabinTexts {
  /** The name of the cabin, as in the app. */
  readonly room: string;
  readonly heading: string;
  readonly text: string;
  readonly points: readonly string[];
  /** What the screen of the app beside it shows, for a person who cannot see it. */
  readonly screen: string;
}

/** A number, or a few words, and the sentence that belongs to it. */
export interface Statement {
  readonly big: string;
  readonly text: string;
}

/** How one platform is called and how the app gets there. True in every state, so that a new state changes no text. */
export interface PlatformTexts {
  readonly name: string;
  readonly how: string;
  /** What the link says once the app is available. */
  readonly link: string;
}

/** The block "Get the app". */
export interface GetTheAppTexts {
  readonly heading: string;
  readonly states: Readonly<Record<Exclude<Platform["state"], "available">, string>>;
  /** Stands beside the code that a phone can scan. */
  readonly scan: string;
  /** What the picture of the app shows. */
  readonly picture: string;
  readonly platforms: Readonly<Record<PlatformId, PlatformTexts>>;
}

/**
 * All texts of the home page in one language; a language that lacks one does not compile.
 *
 * @remarks
 * A fact of `app.config.ts` is never typed into a text, nor a number that the app counts itself. It is put in when the page
 * is made, where the text has its name in braces: `{name}`, `{levels}`, `{freeBooks}` (scripts/public/fill.ts).
 *
 * Only what a reader can do today stands here, in the present tense.
 */
export interface HomeTexts {
  /** The title in a search result. */
  readonly title: string;
  /** The sentence below it there. */
  readonly description: string;
  readonly opening: {
    /** The heading, in lines. */
    readonly lines: readonly [string, string];
    readonly lead: string;
    readonly button: string;
    readonly note: string;
    /** Leads down into the ship. */
    readonly enter: string;
    /** Asks the visitor to scroll. */
    readonly hint: string;
    /** What the picture shows, for a person who cannot see it. */
    readonly picture: string;
  };
  /** What passes by while the ship grows. */
  readonly steps: readonly [Statement, Statement, Statement];
  readonly cabinsHeading: string;
  readonly cabins: Readonly<Record<CabinId, CabinTexts>>;
  readonly zeros: { readonly heading: string; readonly list: readonly Statement[] };
  readonly numbers: { readonly heading: string; readonly list: readonly Statement[] };
  readonly formats: {
    readonly heading: string;
    readonly lead: string;
    readonly groups: Readonly<Record<"books" | "comics" | "audio", string>>;
    readonly protection: string;
    readonly more: string;
  };
  readonly getTheApp: GetTheAppTexts;
  readonly questionsHeading: string;
  readonly questions: readonly Question[];
  readonly ending: { readonly heading: string; readonly text: string; readonly picture: string };
}

/** The words of the frame that every page of the website has. */
export interface FrameTexts {
  readonly skip: string;
  readonly menu: string;
  readonly close: string;
  /** Stops what moves by itself. */
  readonly still: string;
  /** The button that starts the movement for whoever gets the calm page. */
  readonly move: string;
  readonly help: string;
  readonly open: string;
  /** The parts of the home page that the menu leads to. */
  readonly parts: Readonly<Record<"aboard" | "numbers" | "get", string>>;
  readonly pages: Readonly<Record<"compare" | "formats" | "help" | "news", string>>;
  readonly legal: Readonly<Record<"privacy" | "terms", string>>;
  readonly contacts: Readonly<Record<Mailbox, string>>;
  readonly madeBy: string;
  /** The words before the date of the last change. */
  readonly changedOn: string;
}
