// What the page about the kinds of files has to say in every language.

/** All texts of the page in one language. */
export interface FormatsTexts {
  readonly title: string;
  readonly description: string;
  readonly heading: string;
  readonly lead: string;
  /** A sentence for each format of app.config.ts, by its name there. */
  readonly each: Readonly<Record<string, string>>;
  readonly convertHeading: string;
  readonly convert: readonly string[];
  readonly lockedHeading: string;
  readonly locked: readonly string[];
}
