// `pnpm test:recipes`: follows every recipe of docs/EXTENDING.md in one copy of this repository, one after the other. At
// the end it adds one draft of everything that the scaffold commands write, and runs the whole of `pnpm verify` on it all:
// one long check for both, because `pnpm test:scaffold` alone would run the same one again.
//
// Usage: node scripts/recipe-test.ts [name of a recipe]
// With a name it follows the recipes before that one, proves only that one, and leaves out the drafts and `pnpm verify`.
import { existsSync, readFileSync } from "node:fs";
import { findGaps, SOCKET_PLAN } from "./recipes/find-gaps.ts";
import { readRecipes, type Recipe, RECIPES } from "./recipes/read-recipes.ts";
import { followSteps, runRecipe } from "./recipes/run-recipe.ts";
import { draftEverything } from "./scaffold/draft-everything.ts";
import { readModulePlan } from "./scaffold/module-plan.ts";
import { openRepository } from "./scaffold/repository.ts";
import { SOCKETS } from "./scaffold/sockets.ts";
import { endWith, ExpectedFailure } from "./shared/expected-failure.ts";
import { moduleFolder } from "./shared/module-folders.ts";
import { copyRepository, type RepositoryCopy, succeed } from "./shared/repository-copy.ts";

try {
  const root = process.cwd();
  const document = readFileSync(RECIPES, "utf8");
  const recipes = readRecipes(document);
  const wanted = readWanted(process.argv.slice(2), recipes);
  // Before the copy, because it takes no time. Not part of `pnpm verify`: a module that brings a socket would then not
  // pass from its first draft on, and that is a promise of `pnpm new:module`.
  const gaps = findGaps({
    plan: readFileSync(SOCKET_PLAN, "utf8"),
    document,
    recipes,
    commandSockets: SOCKETS.map(({ name }) => name),
    modules: await readModulePlan(root, openRepository(root)),
    isBuilt: (id) => existsSync(`${moduleFolder(id)}/module.ts`),
  });
  if (gaps.length > 0) throw new ExpectedFailure(gaps.join("\n"));
  followInCopy(recipes, wanted);
} catch (error) {
  endWith(error);
}

/** Returns the recipe that the command was asked for, if it was. */
function readWanted(words: readonly string[], recipes: readonly Recipe[]): Recipe | undefined {
  if (words.length === 0) return undefined;
  const name = words.join(" ");
  const wanted = recipes.find((recipe) => recipe.name === name);
  if (wanted !== undefined) return wanted;
  const names = recipes.map((recipe) => `  ${recipe.name}`).join("\n");
  throw new ExpectedFailure(`${RECIPES} has no recipe "${name}". It has:\n${names}`);
}

function followInCopy(recipes: readonly Recipe[], wanted: Recipe | undefined): void {
  const copy = copyRepository();
  try {
    succeed(copy.run("git", "init", "--quiet")); // to go back to an earlier state between two tries
    if (wanted === undefined) {
      for (const recipe of recipes) prove(recipe, copy);
      draftEverything(
        copy,
        SOCKETS.filter(({ name }) => !recipes.some((recipe) => isDraftOf(name, recipe))),
      );
      const { status, output } = copy.run("pnpm", "verify");
      process.stdout.write(output);
      if (status !== 0) {
        throw new ExpectedFailure(
          "The recipes work one by one, but `pnpm verify` above fails on all that they added. The file it names tells what " +
            "to repair: a recipe in which a step is missing, or, when made-up stands in its name, a template of the " +
            "scaffold, which `pnpm test:scaffold` tries alone. When it is neither, look at `pnpm verify` here first.",
        );
      }
      return;
    }
    for (const { steps, name, needsHand } of recipes.slice(0, recipes.indexOf(wanted))) {
      if (!needsHand) followSteps(steps, copy, name);
    }
    prove(wanted, copy);
  } finally {
    copy.remove();
  }
}

/**
 * Says whether a recipe is the command of this socket and nothing more, so that the copy holds such a draft already. A
 * second one would prove nothing new. But it would add one line more to the card of the module, and a card that is just
 * short enough for `pnpm verify` would be too long here.
 */
function isDraftOf(socket: string, { steps, needsHand }: Recipe): boolean {
  const [action, ...more] = steps.flat();
  if (action === undefined || more.length > 0 || needsHand || !("command" in action)) return false;
  return action.command.startsWith(`pnpm new:piece ${socket} `);
}

function prove(recipe: Recipe, copy: RepositoryCopy): void {
  const start = performance.now();
  runRecipe(recipe, copy);
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  process.stdout.write(`PASS  ${recipe.name} (${seconds} s)\n`);
}
