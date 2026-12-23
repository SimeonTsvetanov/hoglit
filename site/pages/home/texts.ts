// What the home page has to say in every language. The texts are beside this file, one file for each language; the store
// texts and llms.txt are made of the same sentences.
import type { Mailbox, Platform, PlatformId } from "../../../app.config.ts";

/** A question a visitor asks, and an answer that can be understood without the rest of the page. */
export interface Question {
  readonly question: string;
  readonly answer: string;
}

/** A heading and what stands under it. */
export interface Section {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

/** The parts of the page that are only words, in the order the page shows them. */
export type SectionId = "readAndListen" | "hedgehog" | "device" | "formats";

/** The words that go with the pictures. `boat` and `ages` are for a visitor who cannot see them. */
export interface PictureTexts {
  readonly boat: string;
  /** The hedgehog at three ages. */
  readonly ages: Readonly<Record<"young" | "grown" | "old", string>>;
  /** Stands under each age, before the number of its level: "Level 45". */
  readonly level: string;
}

/** What is free and what Pro adds. */
export interface PlanTexts {
  readonly heading: string;
  readonly freeHeading: string;
  readonly free: readonly string[];
  readonly proHeading: string;
  /** One line for each module that is not wholly free: the same ids as `TIERS` of `core.entitlements`. */
  readonly pro: Readonly<Record<string, string>>;
  readonly note: string;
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
  readonly platforms: Readonly<Record<PlatformId, PlatformTexts>>;
}

/**
 * All texts of the home page in one language; a language that lacks one does not compile.
 *
 * @remarks
 * A fact of `app.config.ts` is never typed into a text. It is put in when the page is made, where the text has its name
 * in braces: `{name}`, `{minimumAge}`, `{books}`, `{comics}`, `{audio}`.
 *
 * Until something can be installed, the texts speak of what the app will do.
 */
export interface HomeTexts {
  /** Shown while no platform is available, and gone by itself with the first one. */
  readonly unreleased: { readonly status: string; readonly question: Question };
  /** The button that leads to the block "Get the app". */
  readonly howToGet: string;
  readonly pictures: PictureTexts;
  readonly sections: Readonly<Record<SectionId, Section>>;
  readonly plans: PlanTexts;
  readonly getTheApp: GetTheAppTexts;
  readonly questionsHeading: string;
  readonly questions: readonly Question[];
  readonly contacts: Readonly<Record<Mailbox, string>>;
  /** The words before the date of the last change. */
  readonly changedOn: string;
}
