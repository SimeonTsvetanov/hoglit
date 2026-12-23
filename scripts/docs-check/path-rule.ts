// The rule about files: what a document or a comment points to is there.
import { posix } from "node:path";
import { SKIPPED_FOLDERS } from "../structure/files-on-disk.ts";
import { isInside } from "../structure/paths.ts";
import {
  findInProse,
  joinTaskLists,
  listWithFolders,
  PLAN,
  proseOfToday,
  type Documentation,
  type DocsRule,
} from "./documentation.ts";

/** Files and folders that may be named although neither the repository nor a task has them. */
const ELSEWHERE: readonly string[] = [
  "reports", // The research behind the decisions stays in the forge repository.
  "structure-check.mjs", // The forge's script, with which ours is compared.
  "design/scripts/color.mjs", // The forge's script, which measures the contrast of colours.
  "CHANGELOG.md", // Begins with the first release (docs/PLAN.md §7.1).
];

/**
 * A link of Markdown, a text in backticks, or a bare word made of the signs of a path.
 *
 * @remarks
 * A bare word does not begin after a quote, because a path in quotes is an example or an import, nor in the middle of an
 * address. Nor is it a piece of a longer text with an open part, such as `<name>` or a `*`. A `*` right before the word
 * is fine, because that begins *italic* or **bold**; before a hyphen it is a pattern such as `*-rule.ts`.
 */
const POINTER = new RegExp(
  [
    String.raw`\]\((?<link>[^)\s]+)(?:\s+"[^"]*")?\)`,
    "`(?<code>[^`\\n]+)`",
    String.raw`(?<![\w./:@"'>}-]|[\w./-]\*)(?<word>\w[\w./-]*|\.[\w./-]*\/[\w./-]*)` +
      String.raw`(?![\w./-]*(?:[{<]|(?<=\/)\*|\*[./-]*\w))`,
  ].join("|"),
  "g",
);
/** What ends the paths in a text in backticks: an anchor or a section, as in `docs/PLAN.md §7`. */
const ANCHOR_OR_SECTION = /(?:#|\s+§).*$/;
/** What may stand directly behind each path in backticks: a line such as `:12`, and the sign before the next word. */
const LINE_OR_SEPARATOR = /(?::\d[\d:-]*)?[,;]?$/;
/** The endings by which a name alone is known as a file. `.js` is missing: `Node.js` is no file. */
const FILE_NAME = /[\w-]\.(cjs|css|html|jsonc?|md|mjs|sql|tsx?|ya?ml)$/;

/** Every file and folder that a link, a document, a card or a comment names exists. */
export const namedFiles: DocsRule = {
  name: "named files exist",
  find: (documentation) => {
    const { paths, repository } = documentation;
    const known = [...paths, ...listPlanned(joinTaskLists(repository.texts))];
    return findInProse(proseOfToday(documentation), POINTER, ({ groups = {} }, from) => {
      const { link, code, word } = groups;
      if (link !== undefined) return judgeLink(link, from, documentation);
      return (code === undefined ? [word ?? ""] : splitCode(code))
        .map((text) => text.replace(/[./]+$/, ""))
        .filter((name) => isPath(name, paths) && !isElsewhere(name) && !isNamed(name, from, known))
        .map(
          (name) =>
            `names ${name}, which is not there. Correct the path, or bring the file back. A file still to come stands ` +
            `under "Files" of its task (${PLAN} §12, or the list of its wave, docs/WAVE-<n>.md §3) with its full ` +
            "name: of ui/* only the folder may be named. A made-up one stands in quotes or has a part like <name>.",
        );
    });
  },
};

/**
 * Returns the parts of a text in backticks that may be paths: the whole of it, or the arguments of a command.
 *
 * @remarks
 * Among several words only one with a "/" counts, because a title may hold spaces: `Reader app large screens.md`.
 */
function splitCode(code: string): readonly string[] {
  const words = code
    .replace(ANCHOR_OR_SECTION, "")
    .split(/\s+/)
    .map((word) => word.replace(LINE_OR_SEPARATOR, ""));
  return words.length === 1 ? words : words.filter((word) => word.includes("/"));
}

/** A link has to lead somewhere today, so a file of a coming task is not enough. */
function judgeLink(link: string, from: string, { paths }: Documentation): readonly string[] {
  const target = link.replace(/[?#].*$/, "");
  if (target === "" || /^[a-z]+:/.test(target) || paths.has(resolveFrom(from, target))) return [];
  return [
    `links to ${link}, which is not there. Correct the path, seen from the folder of this file.`,
  ];
}

/** Says whether a text is meant as a path: nothing in it is left open, and it ends like a file or begins like ours. */
function isPath(name: string, paths: ReadonlySet<string>): boolean {
  if (!/^[\w./-]+$/.test(name) || name.includes("NNN")) return false;
  const [first = "", ...rest] = name.split("/");
  return FILE_NAME.test(name) || (rest.length > 0 && paths.has(first));
}

/** Says whether a path is not ours to judge: it is {@link ELSEWHERE}, or a build writes it and Git never has it. */
function isElsewhere(name: string): boolean {
  return (
    ELSEWHERE.some((place) => isInside(name, place)) ||
    name.split("/").some((folder) => SKIPPED_FOLDERS.has(folder))
  );
}

/** The end of a path is enough: `storage/port.ts`. With `./` or `../` it starts at the folder of the text. */
function isNamed(name: string, from: string, known: readonly string[]): boolean {
  if (/^\.{1,2}\//.test(name)) return known.includes(resolveFrom(from, name));
  return known.some((path) => path === name || path.endsWith(`/${name}`));
}

function resolveFrom(file: string, path: string): string {
  return posix.join(posix.dirname(file), path).replace(/\/$/, "");
}

/** Returns what the tasks say they will write, with the folders above it. Of `ui/*` the folder counts. */
function listPlanned(taskLists: string): readonly string[] {
  return [...taskLists.matchAll(/^- Files: .*?(?=^- )/gms)]
    .flatMap(([files]) => [...files.matchAll(/`([^`]+)`/g)])
    .map(([, path = ""]) => path.replace(/[^/]*[*{<].*$/, "").replace(/\/$/, ""))
    .flatMap(listWithFolders);
}
