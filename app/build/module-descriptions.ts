// Leaves the sentence `what` of every manifest out of the build. People, the map of the modules and the checks read it in the
// source; the running app never does, and with 36 modules it is 1.5 KB of the first screen.
import type { Plugin } from "vite";

/**
 * The line `what: "…",` of a manifest, as the formatter writes it: on one line or with the text below its name, and in single
 * quotes when the text has double ones.
 */
const DESCRIPTION = /^ {2}what:\s*(["'])(?:\\.|(?!\1)[^\\\n])*\1,$/gm;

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

/** The source of a manifest without its sentence, or `undefined` when it has none, or more than one. */
export function withoutDescription(manifest: string): string | undefined {
  // Its lines stay, so that an error still names the right one.
  const lines = [...manifest.matchAll(DESCRIPTION)];
  if (lines.length !== 1) return undefined;
  return manifest.replace(DESCRIPTION, (line) => "\n".repeat(line.split("\n").length - 1));
}
