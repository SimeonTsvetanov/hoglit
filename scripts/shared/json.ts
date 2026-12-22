// Reads JSON that comes from outside a script (a file, another command) without trusting its shape.
import { ExpectedFailure } from "./expected-failure.ts";

/** Where a text comes from, as a failure message has to describe it. */
export interface Source {
  /** What it is: "package.json in app". */
  readonly name: string;
  /** What to do when it cannot be used: "run `pnpm install`". */
  readonly nextStep: string;
}

/**
 * Returns the JSON object in a text.
 *
 * @throws {@link ExpectedFailure} when the text is not JSON, or is JSON but not an object.
 */
export function parseObject(text: string, source: Source): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (cause) {
    throw unusable(source, "is not JSON", { cause });
  }
  if (!isObject(value)) throw unusable(source, "is not a JSON object");
  return value;
}

/** Returns the failure that says what is wrong with a source and what to do about it. */
export function unusable(source: Source, problem: string, options?: ErrorOptions): ExpectedFailure {
  return new ExpectedFailure(`${source.name} ${problem}: ${source.nextStep}`, options);
}

/** Says whether a value is an object with named fields: not a list and not `null`. */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Says whether a value is a list that holds only texts. An empty list is one. */
export function isListOfTexts(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
