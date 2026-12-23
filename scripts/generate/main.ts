// The generator behind `pnpm generate`: writes the documents that repeat what the code says. It reads the repository in
// the current folder; what the documents say is decided in the files beside this one.
//   (nothing)  writes every document that is out of date
//   --check    writes nothing, and fails when a document is out of date
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { TIERS } from "@app/core/entitlements";
import type * as ModulePlan from "../../docs/architecture/modules.mjs";
import { endWith, ExpectedFailure } from "../shared/expected-failure.ts";
import { CONFIG_FILE, parseConfig } from "../structure/config.ts";
import { readTexts } from "../structure/files-on-disk.ts";
import { loadBuiltModules } from "./built-modules.ts";
import { MIND_MAP, renderDocuments } from "./documents.ts";
import { findUnknownTiers, joinLists, MODULE_PLAN } from "./module-list.ts";
import { findListProblems } from "./module-rules.ts";

/** A generated file: its path from the root, and its text. */
type GeneratedFile = readonly [path: string, text: string];

const ROOT = process.cwd();

try {
  const checkOnly = isCheckOnly(process.argv.slice(2));
  const stale = [...(await makeDocuments())].filter(([path, text]) => readText(path) !== text);
  if (checkOnly) refuseStale(stale);
  else writeStale(stale);
} catch (error) {
  endWith(error);
}

/** Says whether the command only checks. Refuses any other option: a misspelt `--check` would write files. */
function isCheckOnly(options: readonly string[]): boolean {
  const written = options.join(" ");
  if (written !== "" && written !== "--check") {
    throw new ExpectedFailure(
      `The generator does not know "${written}": run \`pnpm generate\` or \`pnpm generate --check\`.`,
    );
  }
  return written === "--check";
}

/** Returns the text every generated file should have. */
async function makeDocuments(): Promise<ReadonlyMap<string, string>> {
  // readTexts reads no HTML, and the map is the one page with a generated block that is HTML.
  const texts = new Map([...readTexts(ROOT), [MIND_MAP, readText(MIND_MAP) ?? ""]]);
  const settings = texts.get(CONFIG_FILE);
  if (settings === undefined) {
    throw new ExpectedFailure(
      `There is no ${CONFIG_FILE} here: run \`pnpm generate\` at the root of the repository.`,
    );
  }
  const { layers } = parseConfig(settings);
  const { FINISHED_WAVES, LAYERS, MODULES, WAVES } = await loadPlan();
  const built = await loadBuiltModules({ root: ROOT, paths: [...texts.keys()], layers });
  const { modules, problems: differences } = joinLists({
    plan: MODULES,
    built,
    finishedWaves: FINISHED_WAVES,
  });
  const problems = [
    ...differences,
    ...findUnknownTiers(MODULES, Object.keys(TIERS)),
    ...findListProblems({ modules: MODULES, layers, finishedWaves: FINISHED_WAVES }),
  ];
  if (problems.length > 0) throw new ExpectedFailure(problems.join("\n"));
  return renderDocuments({ modules, built, layers: LAYERS, waves: WAVES, texts });
}

/** Loads the module plan of the repository in the current folder, like everything else the documents are made from. */
async function loadPlan(): Promise<typeof ModulePlan> {
  const plan: unknown = await import(pathToFileURL(join(ROOT, MODULE_PLAN)).href);
  return plan as typeof ModulePlan; // because the type is taken from that very file
}

function refuseStale(stale: readonly GeneratedFile[]): void {
  if (stale.length > 0) {
    throw new ExpectedFailure(
      `${listPaths(stale)}: not what the code says any more. Run \`pnpm generate\` and commit what it writes.`,
    );
  }
  process.stdout.write("generate: every document is up to date\n");
}

function writeStale(stale: readonly GeneratedFile[]): void {
  for (const [path, text] of stale) writeFileSync(join(ROOT, path), text);
  process.stdout.write(
    `generate: ${stale.length > 0 ? `wrote ${listPaths(stale)}` : "nothing to write"}\n`,
  );
}

function listPaths(documents: readonly GeneratedFile[]): string {
  return documents.map(([path]) => path).join(", ");
}

function readText(path: string): string | undefined {
  const file = join(ROOT, path);
  return existsSync(file) ? readFileSync(file, "utf8") : undefined;
}
