// Compares the recipes with the sockets: those the plan lists, and those the scaffold command knows.
import type { ModuleId } from "@app/core/contracts";
import { RECIPES, type Recipe } from "./read-recipes.ts";

/** The document that lists every socket, also those of later waves. */
export const SOCKET_PLAN = "docs/PLAN.md";

/** Everything {@link findGaps} compares. */
export interface GapCheck {
  /** The text of {@link SOCKET_PLAN}. */
  readonly plan: string;
  /** The text of the document with the recipes. */
  readonly document: string;
  readonly recipes: readonly Recipe[];
  /** The sockets of `pnpm new:piece`, by their names on the command line. */
  readonly commandSockets: readonly string[];
  /** The module plan. */
  readonly modules: readonly { readonly id: ModuleId; readonly wave: number }[];
  /** Says whether the folder of a module holds its manifest. */
  readonly isBuilt: (id: ModuleId) => boolean;
}

/** A socket that comes with a module of a later wave. */
interface LaterSocket {
  readonly name: string;
  readonly module: string;
  readonly wave: string;
}

/**
 * Returns what is missing, a sentence for each: a socket without a word about it, one that exists by now and has no
 * recipe, a later one whose wave is wrong, a recipe that the plan does not list, and a socket of the command that no
 * recipe uses.
 */
export function findGaps(check: GapCheck): readonly string[] {
  const planned = readPlannedSockets(check.plan);
  const later = readLaterSockets(check.document);
  if (planned.length === 0) {
    return [
      `${SOCKET_PLAN} §4 has no table "To add…" any more: repair it, or change find-gaps.ts.`,
    ];
  }
  const explained = new Set([...check.recipes, ...later].map(({ name }) => name));
  return [
    ...planned
      .filter((name) => !explained.has(name))
      .map(
        (name) =>
          `${SOCKET_PLAN} §4 lists "${name}", and ${RECIPES} does not. Write its recipe, "### ${name}"; while the socket ` +
          'does not exist, a line under "What comes later" is enough.',
      ),
    ...later.flatMap((socket) => judgeLater(socket, check, planned)),
    // Without its row nobody would miss the recipe on the day it is gone.
    ...check.recipes
      .filter(({ name }) => !planned.includes(name))
      .map(
        ({ name }) =>
          `${RECIPES} has the recipe "${name}", and ${SOCKET_PLAN} §4 has no such row. Add the row, or take over its name.`,
      ),
    ...check.commandSockets
      .filter((socket) => !usesCommand(check.recipes, `pnpm new:piece ${socket} `))
      .map(
        (socket) => `No recipe uses \`pnpm new:piece ${socket} <name>\`. Write one in ${RECIPES}.`,
      ),
  ];
}

/** Returns the first cell of each row, as a heading: `a look (day, evening)` → `A look`. */
function readPlannedSockets(plan: string): readonly string[] {
  return readRows(plan, "| To add… |").map(([cell = ""]) => {
    const name = cell.replace(/ \(.*\)$/, "");
    return name.charAt(0).toUpperCase() + name.slice(1);
  });
}

function readLaterSockets(document: string): readonly LaterSocket[] {
  return readRows(document, "| Socket | Comes with |").map(
    ([name = "", module = "", wave = ""]) => ({
      name,
      module: module.replaceAll("`", ""),
      wave,
    }),
  );
}

/** Returns the cells of the table whose heading begins so. */
function readRows(text: string, heading: string): readonly (readonly string[])[] {
  const [, table = ""] = text.split(`\n${heading}`);
  const [rows = ""] = table.split("\n\n");
  return rows
    .trimEnd()
    .split("\n")
    .slice(2) // the rest of the heading, and the line under it
    .map((row) => row.split(" | ").map((cell) => cell.replace(/^\| | \|$/g, "").trim()));
}

function judgeLater(
  { name, module, wave }: LaterSocket,
  { modules, isBuilt, recipes }: GapCheck,
  planned: readonly string[],
): readonly string[] {
  const place = `${RECIPES}, "What comes later", "${name}"`;
  const found = modules.find(({ id }) => id === module);
  if (found === undefined) {
    return [`${place}: the module plan has no ${module}. Name the module that brings the socket.`];
  }
  const problems: string[] = [];
  if (!planned.includes(name)) {
    problems.push(
      `${place}: ${SOCKET_PLAN} §4 has no such row. Take the name from there, or remove the line.`,
    );
  }
  if (recipes.some((recipe) => recipe.name === name)) {
    problems.push(`${place}: it has its recipe already. Remove the line.`);
  } else if (isBuilt(found.id)) {
    problems.push(
      `${place}: ${module} is built, so the socket exists. Write its recipe and remove the line.`,
    );
  }
  if (wave !== String(found.wave)) {
    problems.push(
      `${place}: the module plan has ${module} in wave ${String(found.wave)}. Correct the line.`,
    );
  }
  return problems;
}

function usesCommand(recipes: readonly Recipe[], start: string): boolean {
  return recipes.some(({ steps }) =>
    steps.flat().some((action) => "command" in action && action.command.startsWith(start)),
  );
}
