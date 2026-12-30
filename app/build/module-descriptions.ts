// Leaves out of the build what the running app never reads in a manifest: the sentence `what`, what a reader notices without the module,
// where its public words stand, its wave, and the core rules that it needs. The map of the modules, the checks and the site read them
// in the source. With 40 modules they are 4 KB of the first screen.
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

/** The line with the wave. */
const WAVE = /^ {2}wave: \d+,$/gm;

/** The list of what a module needs, on one line or on several. */
const NEEDS = /^ {2}needs: \[[^\]]*\]/gm;

/** A core rule in that list. Nobody can ask for its context, so whether it was named is only a question for the checks. */
const CORE_RULE = /"core\.[\w-]+",?/g;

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
    .replace(WAVE, "")
    .replace(NEEDS, (list) => list.replace(CORE_RULE, ""))
    .replace(WHAT_IS_MISSED, (text, name: string) => `${name}${keepLines(text)}""`);
}
