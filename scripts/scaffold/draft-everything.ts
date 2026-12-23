// One draft of everything that the scaffold commands can write, put into a copy of this repository. `pnpm test:scaffold`,
// `pnpm test:recipes` and commands.test.ts use it. Not in the folder test/, because recipe-test.ts is no test file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ModuleId } from "@app/core/contracts";
import { type RepositoryCopy, succeed } from "../shared/repository-copy.ts";
import { MODULE_PLAN } from "./module-plan.ts";
import type { Socket } from "./socket.ts";
import { SOCKETS } from "./sockets.ts";

/** The name of every piece it drafts. A real one may take any of the names that the messages show. */
const PIECE_NAME = "made-up";

/**
 * One line of the module plan for every layer, made up, so that this test does not change when a planned module is built.
 * They need each other, because the plan may not name a core or platform module that nobody needs. The feature sends an
 * event that wave 1 sends anyway: with an earlier sender, a listener marked "from wave 3" would have nothing to wait for.
 */
const PLAN_LINES: Readonly<Record<ModuleId, string>> = {
  "feature.made-up":
    "'Made up: it isn\\'t \"real\", and it says so in a sentence that is longer than a line of code may be', " +
    "['core.entitlements', 'platform.made-up', 'shell.made-up'], { tier: 'free', off: 'It isn\\'t there', " +
    "emits: ['position.changed'], hears: ['book.added', 'book.removed'], slot: 'home' }",
  "shell.made-up": "'Made up', ['engine.made-up']",
  "engine.made-up": "'Made up', ['core.made-up'], { tier: 'free', off: 'Nothing' }",
  "platform.made-up": "'Made up', ['core.contracts']",
  "core.made-up": "'Made up', ['core.contracts']",
  "edge.made-up": "'Made up', ['core.made-up'], { off: 'Nothing' }",
};

/**
 * Drafts a module in every layer and a piece for every socket, with the commands as anyone types them.
 *
 * @param sockets - Those that get a piece, when some have one already.
 * @returns The files that the commands say they wrote or changed.
 */
export function draftEverything(
  { folder, run }: RepositoryCopy,
  sockets: readonly Socket[] = SOCKETS,
): readonly string[] {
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
    ...sockets.map(({ name }) => run("pnpm", "new:piece", name, PIECE_NAME)),
  ].map(succeed);
  const paths = outputs.join("\n").matchAll(/^ {2}(?:new|changed) +(\S+)$/gm);
  return [...new Set([...paths].map(([, path = ""]) => path))];
}
