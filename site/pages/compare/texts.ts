// What the page that compares the app with others has to say in every language. The facts about the others are in others.ts.
import type { OtherId, PetAppId, RowId } from "./others.ts";

/** All texts of the page in one language. */
export interface CompareTexts {
  readonly title: string;
  readonly description: string;
  readonly heading: string;
  /** The answer in two sentences, for whoever reads no further. */
  readonly lead: string;
  /** Where the facts are from, with `{readOn}` for the day on which they were read. */
  readonly source: string;
  /** The same in a line, below the short table of the home page. */
  readonly homeHeading: string;
  readonly homeLead: string;
  readonly more: string;
  readonly feature: string;
  /** How a cell begins that says yes, and the whole cell where nothing is known. */
  readonly yes: string;
  readonly silent: string;
  readonly rows: Readonly<Record<RowId, string>>;
  /** The cells of the app itself. */
  readonly ours: Readonly<Record<RowId, string>>;
  /** The cells of the others. */
  readonly others: Readonly<Record<OtherId, Readonly<Record<RowId, string>>>>;
  readonly insteadHeading: string;
  /** What a reader gets here and not there, next to each of the others. */
  readonly instead: Readonly<Record<OtherId, string>>;
  readonly petsHeading: string;
  readonly petsLead: string;
  readonly pets: Readonly<Record<PetAppId, string>>;
  readonly oursHeading: string;
  readonly oursList: readonly string[];
}
