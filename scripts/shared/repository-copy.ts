// A copy of this repository in a temporary folder, for a command that has to change files and then run the checks on the
// result: the scaffold drafts into one, the removal test takes a module out of one.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ExpectedFailure } from "./expected-failure.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
/**
 * How Git tells its hooks, and the commands of a rebase, which repository they belong to. With them in the environment Git
 * would work on that repository from any folder: `git add` in the copy would change the index of the real one.
 */
const PLACES_OF_GIT: ReadonlySet<string> = new Set([
  "GIT_COMMON_DIR",
  "GIT_DIR",
  "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY",
  "GIT_PREFIX",
  "GIT_WORK_TREE",
]);

/** Says that a test is running. A build that inherits it from Vitest takes in what React has for developers, 54 KB more. */
const MODE_OF_THE_TEST = "NODE_ENV";

/** Empty in the copy: inside it, this test would make a copy of its own, and that one another. */
const TEST_WITH_A_COPY = "scripts/scaffold/commands.test.ts";

/** It stays as a file, because documents and comments name it. */
const EMPTY_TEST =
  'import { it } from "vitest";\n\nit.todo("runs in the repository that this one is a copy of");\n';

/** A command that was run, and what came of it. */
interface Finished {
  /** As it was typed: `pnpm install --frozen-lockfile`. */
  readonly command: string;
  /** `null` when it did not start, or was killed. */
  readonly status: number | null;
  /** What it printed, errors too. */
  readonly output: string;
}

/** The copy, and what can be done with it. */
export interface RepositoryCopy {
  readonly folder: string;
  /** Runs a command at the root of the copy. */
  readonly run: (command: string, ...words: readonly string[]) => Finished;
  readonly remove: () => void;
}

/**
 * Copies every file that Git knows or would add, and installs the packages from pnpm's store, without the network.
 *
 * @param root - The repository to copy; this one by default.
 * @throws {@link ExpectedFailure} when a command failed on the way. Then no copy is left behind.
 */
export function copyRepository(root = ROOT): RepositoryCopy {
  const folder = mkdtempSync(join(tmpdir(), "repository-copy-"));
  const run = (command: string, ...words: readonly string[]): Finished =>
    runIn(folder, command, words);
  const remove = (): void => {
    rmSync(folder, { recursive: true, force: true });
  };
  try {
    for (const path of listFiles(root)) {
      if (path !== TEST_WITH_A_COPY) cpSync(join(root, path), join(folder, path));
    }
    if (existsSync(join(root, TEST_WITH_A_COPY))) {
      writeFileSync(join(folder, TEST_WITH_A_COPY), EMPTY_TEST);
    }
    succeed(run("pnpm", "install", "--frozen-lockfile", "--prefer-offline"));
  } catch (error) {
    remove();
    throw error;
  }
  return { folder, run, remove };
}

/** Returns the path of every file to copy. */
export function listFiles(root: string): readonly string[] {
  const words = ["ls-files", "-z", "--cached", "--others", "--exclude-standard"];
  const paths = succeed(runIn(root, "git", words)).split("\0");
  return paths.filter(
    (path) =>
      path !== "" &&
      // Git lists a deleted file until its deletion is staged, which is how every rename looks at first.
      existsSync(join(root, path)),
  );
}

/**
 * Returns the output of a command that worked.
 *
 * @throws {@link ExpectedFailure} when it did not, with what the command said.
 */
export function succeed({ command, status, output }: Finished): string {
  if (status === 0) return output;
  const end = status === null ? "did not run to its end" : `ended with ${String(status)}`;
  throw new ExpectedFailure(
    `\`${command}\` ${end}. Repair what it says here, then try again:\n${output}`,
  );
}

/**
 * Runs a command in a folder and waits for it. Nothing appears on the screen: what it printed is in the answer. Git there
 * finds the repository of that folder, and no other, and a build there is the build that ships.
 */
export function runIn(folder: string, command: string, words: readonly string[]): Finished {
  const { status, stdout, stderr, error } = spawnSync(command, words, {
    cwd: folder,
    encoding: "utf8",
    maxBuffer: Infinity, // because Node kills a command after 1 MB of output, and a red check prints the most
    env: Object.fromEntries(
      Object.entries(process.env).filter(
        ([name]) => !PLACES_OF_GIT.has(name) && name !== MODE_OF_THE_TEST,
      ),
    ),
  });
  return {
    command: [command, ...words].join(" "),
    status,
    output: error === undefined ? `${stdout}${stderr}` : error.message,
  };
}
