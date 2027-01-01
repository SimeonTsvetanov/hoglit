// Puts the facts into the texts, so that no text repeats a fact.
import type { AppLanguage } from "@app/core/contracts";
import type { AppFacts } from "../../app.config.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { mailAddress } from "./addresses.ts";
import { READ_ON } from "../../site/pages/compare/others.ts";
import { countAll } from "./counted.ts";
import { sayDate } from "./languages.ts";

/** Returns a text with the fact in place of each name in braces. */
export type Fill = (text: string) => string;

const NAME_IN_BRACES = /\{([^{}]*)\}/g;

/**
 * Returns the function that puts these facts into a text of this language.
 *
 * @throws {@link ExpectedFailure} from that function, when a text names no known fact or an empty one, or has a brace too
 * many.
 */
export function fillWith(facts: AppFacts, language: AppLanguage): Fill {
  const { name, minimumAge, formats, owner, platforms } = facts;
  const webApp = platforms.find(({ id }) => id === "web")?.address;
  const values = new Map([
    ...countAll(facts, language),
    ["name", name],
    ["readOn", sayDate(READ_ON, language)],
    ["minimumAge", String(minimumAge)],
    ["ownerName", owner.name[language]],
    ["mailProvider", owner.mailProvider],
    ["privacyMail", mailAddress(facts, "privacy")],
    ["supportMail", mailAddress(facts, "support")],
    ...(webApp === undefined ? [] : [["appHost", new URL(webApp).host] as const]),
    ...Object.entries(formats).map(([kind, names]) => [kind, names.join(", ")] as const),
  ]);
  return (text) => {
    refuseLoneBrace(text);
    return text.replaceAll(NAME_IN_BRACES, (_, key: string) => {
      const value = values.get(key);
      if (value === undefined) {
        throw new ExpectedFailure(
          `A public text asks for {${key}}, which is no fact: write one of ${[...values.keys()].join(", ")}, or add ` +
            `the fact in scripts/public/fill.ts. The text: ${text}`,
        );
      }
      if (value.trim() === "") {
        throw new ExpectedFailure(
          `The fact {${key}} is empty in app.config.ts: write it there, or [NAME] in its place while it is not known.`,
        );
      }
      return value;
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
