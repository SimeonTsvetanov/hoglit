// A copy of this repository in a temporary folder, with one draft of everything the scaffold commands can write.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ModuleId } from "@app/core/contracts";
import { MODULE_PLAN } from "../module-plan.ts";
import { SOCKETS } from "../sockets.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** Empty in the copy: inside it, this test would make a copy of its own, and that one another. */
const TEST_OF_THE_COMMANDS = "scripts/scaffold/commands.test.ts";

/** It stays as a file, because documents and comments name it. */
const EMPTY_TEST =
  'import { it } from "vitest";\n\nit.todo("runs in the repository that this one is a copy of");\n';

/** The name of every piece it drafts. A real one may take any of the names that the messages show. */
const PIECE_NAME = "made-up";

/**
 * One line of the module plan for every layer, made up, so that this test does not change when a planned module is built.
 * They need each other, because the plan may not name a core or platform module that nobody needs.
 */
const PLAN_LINES: Readonly<Record<ModuleId, string>> = {
  "feature.made-up":
    "'Made up: it isn\\'t \"real\", and it says so in a sentence that is longer than a line of code may be', " +
    "['core.entitlements', 'platform.made-up', 'shell.made-up'], { tier: 'free', off: 'It isn\\'t there', " +
    "emits: ['note.changed'], hears: ['book.added', 'book.removed'], slot: 'home' }",
  "shell.made-up": "'Made up', ['engine.made-up']",
  "engine.made-up": "'Made up', ['core.made-up'], { tier: 'free', off: 'Nothing' }",
  "platform.made-up": "'Made up', ['core.contracts']",
  "core.made-up": "'Made up', ['core.contracts']",
  "edge.made-up": "'Made up', ['core.made-up'], { off: 'Nothing' }",
};

/** A command that ran to its end. */
interface Finished {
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
 * @throws An error with the output of the command that failed. Then no copy is left behind.
 */
export function copyRepository(root = ROOT): RepositoryCopy {
  const folder = mkdtempSync(join(tmpdir(), "scaffold-"));
  const run = (command: string, ...words: readonly string[]): Finished =>
    runIn(folder, command, words);
  const remove = (): void => {
    rmSync(folder, { recursive: true, force: true });
  };
  try {
    for (const path of listFiles(root)) {
      if (path !== TEST_OF_THE_COMMANDS) cpSync(join(root, path), join(folder, path));
    }
    if (existsSync(join(root, TEST_OF_THE_COMMANDS))) {
      writeFileSync(join(folder, TEST_OF_THE_COMMANDS), EMPTY_TEST);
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
 * Drafts a module in every layer and a piece for every socket, with the commands as anyone types them.
 *
 * @returns The files that the commands say they wrote or changed.
 */
export function draftEverything({ folder, run }: RepositoryCopy): readonly string[] {
  const plan = join(folder, MODULE_PLAN);
  const lines = Object.entries(PLAN_LINES).map(([id, rest]) => `  m('${id}', ${rest}),`);
  const start = "export const MODULES = [\n";
  writeFileSync(
    plan,
    readFileSync(plan, "utf8").replace(start, () => `${start}${lines.join("\n")}\n`),
  );
  const glossary = join(folder, "docs/GLOSSARY.md");
  const names = Object.keys(PLAN_LINES).map((id) => `\`${id}\``);
  writeFileSync(glossary, `${readFileSync(glossary, "utf8")}\nMade up: ${names.join(", ")}.\n`);
  const outputs = [
    ...Object.keys(PLAN_LINES).map((id) => run("pnpm", "new:module", id)),
    ...SOCKETS.map(({ name }) => run("pnpm", "new:piece", name, PIECE_NAME)),
  ].map(succeed);
  const paths = outputs.join("\n").matchAll(/^ {2}(?:new|changed) +(\S+)$/gm);
  return [...new Set([...paths].map(([, path = ""]) => path))];
}

/** Returns the output of a command that worked. Any other ends the test with what the command said. */
export function succeed({ status, output }: Finished): string {
  if (status !== 0) {
    throw new Error(`A command ended with ${String(status)}:\n${output}`);
  }
  return output;
}

function runIn(folder: string, command: string, words: readonly string[]): Finished {
  const { status, stdout, stderr, error } = spawnSync(command, words, {
    cwd: folder,
    encoding: "utf8",
  });
  return { status, output: error === undefined ? `${stdout}${stderr}` : error.message };
}
