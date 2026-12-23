// The scaffold's only access to the disk: reads the repository, and carries out a draft.
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { format, resolveConfig } from "prettier";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { Draft, RepositoryFiles } from "./draft.ts";

type FormattedTexts = readonly (readonly [path: string, text: string])[];

/** Lets a draft read the repository in a folder. */
export function openRepository(root: string): RepositoryFiles {
  const exists = (path: string): boolean => existsSync(join(root, path));
  return {
    exists,
    read: (path) => {
      if (exists(path)) return readFileSync(join(root, path), "utf8");
      throw new ExpectedFailure(
        `there is no ${path} here: run the command at the root of the repository`,
      );
    },
    list: (folder) => (exists(folder) ? readdirSync(join(root, folder)) : []),
  };
}

/**
 * Writes a draft into the repository in a folder, and returns what to tell the author.
 *
 * @remarks
 * What can be known before is checked before the first file is written. When writing itself fails, what was written is
 * taken back. So a refusal always leaves the repository as it was.
 *
 * @throws {@link ExpectedFailure} when one of the new files exists, for nothing is ever overwritten, when a file that
 * gets a line is not valid code, or when the disk refuses a file.
 */
export async function writeDraft(root: string, draft: Draft): Promise<string> {
  const taken = Object.keys(draft.newFiles).filter((path) => existsSync(join(root, path)));
  if (taken.length > 0) {
    throw new ExpectedFailure(
      `${taken.join(", ")}: there already, and no file is overwritten. Choose another name, or delete what is there ` +
        "first. Nothing was written.",
    );
  }
  const newTexts = await formatAll(root, draft.newFiles);
  const changedTexts = await formatChanged(root, draft.changedFiles);
  const undoSteps: (() => void)[] = [];
  try {
    for (const [path, text] of newTexts) createFile(join(root, path), text, undoSteps);
    for (const [path, text] of changedTexts) changeFile(join(root, path), text, undoSteps);
  } catch (cause) {
    for (const undo of undoSteps.toReversed()) undo();
    const problem = cause instanceof Error ? cause.message : String(cause);
    throw new ExpectedFailure(
      `A file could not be written (${problem}). Everything was put back: repair that and run the command again.`,
      { cause },
    );
  }
  return describeWritten(draft);
}

/** Creates a file and the folders it needs. Each step tells how to undo it as soon as it has happened. */
function createFile(target: string, text: string, undoSteps: (() => void)[]): void {
  const remove = (path: string) => (): void => {
    rmSync(path, { recursive: true, force: true });
  };
  const firstNewFolder = mkdirSync(dirname(target), { recursive: true });
  if (firstNewFolder !== undefined) undoSteps.push(remove(firstNewFolder));
  // Opened first and filled afterwards. "wx" refuses a file that appeared since the check, and that one is not ours to
  // remove; a file that a full disk left half written is.
  closeSync(openSync(target, "wx"));
  undoSteps.push(remove(target));
  writeFileSync(target, text);
}

function changeFile(target: string, text: string, undoSteps: (() => void)[]): void {
  const before = readFileSync(target, "utf8");
  undoSteps.push(() => {
    writeFileSync(target, before);
  });
  writeFileSync(target, text);
}

/** Formats the files that get a line. When that fails, it looks whether the file was broken before the draft. */
async function formatChanged(root: string, texts: Draft["changedFiles"]): Promise<FormattedTexts> {
  try {
    return await formatAll(root, texts);
  } catch (error) {
    for (const path of Object.keys(texts)) await checkIsCode(root, path);
    throw error; // every file was fine without our line, so the mistake is in the draft
  }
}

/** Refuses a file on the disk that is not valid code. A merge conflict that nobody settled is the usual reason. */
async function checkIsCode(root: string, path: string): Promise<void> {
  try {
    await formatAll(root, { [path]: readFileSync(join(root, path), "utf8") });
  } catch (cause) {
    // The first line says what is wrong and where; the lines after it show the code around the place.
    const [problem = ""] = (cause instanceof Error ? cause.message : String(cause)).split("\n");
    throw new ExpectedFailure(
      `${path} cannot be read as code (${problem}): repair it and run the command again. Nothing was written.`,
      { cause },
    );
  }
}

/** Brings the texts into the form that lint asks for: how a line breaks depends on the names put into it. */
async function formatAll(
  root: string,
  texts: Readonly<Record<string, string>>,
): Promise<FormattedTexts> {
  return Promise.all(
    Object.entries(texts).map(async ([path, text]) => {
      if (path.endsWith(".md")) return [path, text] as const; // documents are wrapped by hand (.prettierignore)
      const filepath = join(root, path);
      return [path, await format(text, { ...(await resolveConfig(filepath)), filepath })] as const;
    }),
  );
}

function describeWritten({ name, newFiles, changedFiles, note }: Draft): string {
  return [
    `A draft of ${name}. It passes \`pnpm verify\` and is not finished.`,
    ...Object.keys(newFiles).map((path) => `  new      ${path}`),
    ...Object.keys(changedFiles).map((path) => `  changed  ${path}`),
    `Next: settle every TODO(${name}), and the todo tests that \`pnpm test\` counts. Then run \`pnpm verify\`.`,
    ...(note === undefined ? [] : [note]),
    "",
  ].join("\n");
}
