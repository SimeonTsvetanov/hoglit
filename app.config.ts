// The facts file: what the app is called, where it lives and what it can do. Every public surface is generated from it
// by `pnpm public:write` and `pnpm site:build` (docs/STACK.md, "The public layer"): the website, llms.txt, the store
// texts, the head of README.md and, by the build of the app, its privacy page. A fact stands here once; the sentences
// around it are in site/pages/.
import type { AppLanguage } from "@app/core/contracts";

/** An address on the internet. Never one without encryption. */
export type WebAddress = `https://${string}`;

/** A way to get the app. */
export type PlatformId = "web" | "android" | "iphone";

/**
 * A platform and its state. `available` can be had today; only this one is a link, so it does not compile without an
 * address. `soon` and `later` are the words a visitor reads until then: they promise no order among the platforms.
 */
export type Platform =
  | { readonly id: PlatformId; readonly state: "soon" | "later"; readonly address?: WebAddress }
  | { readonly id: PlatformId; readonly state: "available"; readonly address: WebAddress };

/** The part of a mail address before the `@`. All of them reach us (docs/DECISIONS.md, 2026-12-22). */
export type Mailbox = "hello" | "support" | "privacy";

/** Everything the public surfaces have to know about the app. */
export interface AppFacts {
  /** The brand name. Never a storage key, a package scope or an id: those use `INTERNAL_ID` of `@app/core`. */
  readonly name: string;
  /** Where the website stands; the mail addresses end with it. */
  readonly domain: string;
  /** In the order the visitor sees them. */
  readonly platforms: readonly Platform[];
  readonly mailboxes: readonly Mailbox[];
  /**
   * Who answers for the data of readers, as each language writes the name, and the company that keeps our letters. The
   * privacy page names both. A value in square brackets is still open: `pnpm publish:app` refuses a page that shows one.
   */
  readonly owner: {
    readonly name: Readonly<Record<AppLanguage, string>>;
    readonly mailProvider: string;
  };
  /** The youngest reader the app is declared for, in years. */
  readonly minimumAge: number;
  /** The file formats the app opens, by the names readers know. */
  readonly formats: Readonly<Record<"books" | "comics" | "audio", readonly string[]>>;
  /**
   * The app in a few words and in one sentence, for each language. The name, a colon and the tagline make the title in a
   * search result and in the store, at most 30 characters; the description is also the store's short text, at most 80.
   */
  readonly about: Readonly<
    Record<AppLanguage, { readonly tagline: string; readonly description: string }>
  >;
}

const DOMAIN = "hoglit.com";
/** The app has an address of its own, so that nothing on the website can reach what readers keep in it. */
const WEB_APP = `https://app.${DOMAIN}/` as const;

/** The facts. There is no price among them: Moni sets it before the launch (docs/DECISIONS.md, F7). */
export const APP: AppFacts = {
  name: "Hoglit",
  domain: DOMAIN,
  platforms: [
    { id: "web", state: "available", address: WEB_APP },
    { id: "android", state: "soon" },
    { id: "iphone", state: "later" },
  ],
  mailboxes: ["hello", "support", "privacy"],
  owner: {
    name: {
      en: "Simeon Tsvetanov",
      bg: "Симеон Цветанов",
    },
    mailProvider: "Gmail (Google)",
  },
  minimumAge: 13,
  formats: {
    books: [
      "EPUB",
      "KEPUB",
      "MOBI",
      "PRC",
      "AZW3",
      "FB2",
      "PDF",
      "TXT",
      "HTML",
      "MHTML",
      "Markdown",
      "SFB",
      "DOCX",
      "DOC",
      "ODT",
      "RTF",
      "CHM",
      "DJVU",
    ],
    comics: ["CBZ", "CBR", "CB7", "CBT"],
    audio: ["MP3", "M4B", "M4A", "Opus", "Vorbis", "FLAC", "WAV"],
  },
  about: {
    en: {
      tagline: "ebooks and audiobooks",
      description: "One library for ebooks and audiobooks, with a hedgehog that grows as you read.",
    },
    bg: {
      tagline: "книги и аудиокниги",
      description: "Книги и аудиокниги на едно място и таралеж, който расте, докато четеш.",
    },
  },
};
