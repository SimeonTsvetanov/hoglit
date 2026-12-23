// The record of a sample: what it is, who allows us to have it, where it comes from and what we changed.
import * as z from "zod/mini";

const text = z.string().check(z.regex(/\S/, "it is empty: write it"));
const day = z.iso.date("write the day as 2026-12-31");
const fingerprint = z
  .string()
  .check(z.regex(/^[0-9a-f]{64}$/, "write the SHA-256 as 64 signs, 0 to 9 and a to f"));
/** No test can compare it with the file it stands for, so the zeros of an unfinished record are refused here. */
const sourceFingerprint = z
  .string()
  .check(
    z.regex(
      /^(?!0{64}$)[0-9a-f]{64}$/,
      "write the SHA-256 of the file you fetched: sha256sum <file>",
    ),
  );
/** Stricter than `z.url`, which takes `https:x` and a name with a password for an address. */
const address = z
  .string()
  .check(
    z.regex(
      /^https:\/\/[^/@\s]+\.[^/@\s]+\/\S*$/,
      "write the whole address of the file, with https",
    ),
  );

/** A file that somebody else published, as it was on the day it was fetched. */
const publishedSource = z.strictObject({
  address,
  fetched: day,
  /** The SHA-256 of the file at that address, before anything was changed. */
  fingerprint: sourceFingerprint,
});

const common = {
  title: text,
  author: text,
  /** The language of the text, as the book itself names it. */
  language: z.enum(["bg", "en"]),
  /** What the sample is on the shelf for: the kinds and the ugly cases it brings. */
  shows: text,
  /** What we did to the source, or "nothing". */
  changes: text,
  /** The SHA-256 of the sample: of the text file, or of the packed book. */
  fingerprint,
};

/**
 * What stands in a `record.json`. An unknown field is refused, so that a misspelt one is not lost.
 *
 * @remarks
 * Three licences are possible, and each asks for its own proof. A fourth is a decision (docs/DECISIONS.md, 2026-12-23,
 * wave 1, answer 14).
 */
export const sampleRecord = z.discriminatedUnion("licence", [
  z.strictObject({
    ...common,
    licence: z.literal("public domain"),
    /** Why the text is free: who wrote it, when that person died, when it was first printed. */
    freeBecause: text,
    source: publishedSource,
  }),
  z.strictObject({
    ...common,
    licence: z.literal("CC BY 4.0"),
    /** The words with which its author wants to be named. */
    attribution: text,
    source: publishedSource,
  }),
  z.strictObject({
    ...common,
    /** Written for this repository, so nobody has to allow it. */
    licence: z.literal("ours"),
    source: z.strictObject({ written: day }),
  }),
]);

/** The record of one sample. */
export type SampleRecord = Readonly<z.infer<typeof sampleRecord>>;

/**
 * Reads the text of a `record.json`.
 *
 * @returns The record, or a sentence for each field that is wrong.
 */
export function parseRecord(
  json: string,
): { readonly record: SampleRecord } | { readonly mistakes: readonly string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    // because an editor shows the place, which the error only names
    return {
      mistakes: ["the record: it is not JSON; open the file in an editor, which marks the place"],
    };
  }
  const { data, error } = sampleRecord.safeParse(raw, { error: explain });
  if (error === undefined) return { record: data };
  return {
    mistakes: error.issues.map(
      ({ path, message }) => `${path.join(".") || "the record"}: ${message}`,
    ),
  };
}

/** Says what to do about a field without words of its own above. zod/mini by itself only says "Invalid input". */
function explain({ code, keys }: { readonly code?: string; readonly keys?: unknown }): string {
  if (code === "unrecognized_keys" && Array.isArray(keys)) {
    return `nobody reads ${keys.join(", ")}: correct the name or take it out`;
  }
  return "it is missing or not one of the values allowed: see samples/src/record.ts";
}
