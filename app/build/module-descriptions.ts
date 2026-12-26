// Leaves out of the build what a manifest says for people: the sentence `what`, what a reader notices without the module, and where
// its public words stand. The map of the modules, the checks and the site read them in the source; the running app never does, and
// with 40 modules they are 4 KB of the first screen.
import type { Plugin } from "vite";

/**
 * The line `what: "…",` of a manifest, as the formatter writes it: on one line or with the text below its name, and in single
 * quotes when the text has double ones.
 */
const DESCRIPTION = /^ {2}what:\s*(["'])(?:\\.|(?!\1)[^\\\n])*\1,$/gm;

/** The text after `readerNotices:`. The field stays, empty, because it stands in the middle of a line. */
const WHAT_IS_MISSED = /(\breaderNotices:)\s*(["'])(?:\\.|(?!\2)[^\\\n])*\2/g;

/** The line `publicWords: …,`, which the formatter always writes as one. */
const PUBLIC_WORDS = /^ {2}publicWords: .*,$/gm;

/**
 * Takes the sentence out of each `module.ts` before it is compiled. Fails the build when a manifest does not have exactly
 * one, so that the rule cannot stop working unseen.
 */
export function leaveOutDescriptions(): Plugin {
  return {
    name: "module-descriptions",
    apply: "build",
    enforce: "pre",
    transform: {
      filter: { id: /\/src\/(.+\/)?module\.ts$/, code: "defineModule(" },
      handler(code, id) {
        const short = withoutDescription(code);
        if (short === undefined) this.error(`${id} must have one line \`what: "…",\`.`);
        return { code: short, map: null };
      },
    },
  };
}

/** The source of a manifest without what is for people, or `undefined` when it has no sentence `what`, or more than one. */
export function withoutDescription(manifest: string): string | undefined {
  // Its lines stay, so that an error still names the right one.
  const lines = [...manifest.matchAll(DESCRIPTION)];
  if (lines.length !== 1) return undefined;
  const keepLines = (text: string): string => "\n".repeat(text.split("\n").length - 1);
  return manifest
    .replace(DESCRIPTION, keepLines)
    .replace(PUBLIC_WORDS, "")
    .replace(WHAT_IS_MISSED, (text, name: string) => `${name}${keepLines(text)}""`);
}
