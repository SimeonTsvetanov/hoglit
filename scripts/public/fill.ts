// Puts the facts into the texts, so that no text repeats a fact.
import type { AppFacts } from "../../app.config.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** Returns a text with the fact in place of each name in braces. */
export type Fill = (text: string) => string;

const NAME_IN_BRACES = /\{([^{}]*)\}/g;

/**
 * Returns the function that puts these facts into a text.
 *
 * @throws {@link ExpectedFailure} from that function, when a text names no known fact or has a brace too many.
 */
export function fillWith({ name, minimumAge, formats }: AppFacts): Fill {
  const values = new Map([
    ["name", name],
    ["minimumAge", String(minimumAge)],
    ...Object.entries(formats).map(([kind, names]) => [kind, names.join(", ")] as const),
  ]);
  return (text) => {
    refuseLoneBrace(text);
    return text.replaceAll(NAME_IN_BRACES, (_, key: string) => {
      const value = values.get(key);
      if (value !== undefined) return value;
      throw new ExpectedFailure(
        `A public text asks for {${key}}, which is no fact: write one of ${[...values.keys()].join(", ")}, or add the ` +
          `fact in scripts/public/fill.ts. The text: ${text}`,
      );
    });
  };
}

/** A brace without its partner names no fact, so it would reach the reader as it stands. */
function refuseLoneBrace(text: string): void {
  if (!/[{}]/.test(text.replaceAll(NAME_IN_BRACES, ""))) return;
  throw new ExpectedFailure(
    `A public text has a brace without its partner: write a fact as {name}. The text: ${text}`,
  );
}
