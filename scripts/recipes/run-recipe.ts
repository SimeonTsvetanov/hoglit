// Follows a recipe in a copy of the repository, as a reader would, and says which step does not work.
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { type RepositoryCopy, succeed } from "../shared/repository-copy.ts";
import { applyChange, type Change } from "./change.ts";
import { type Action, type Forgotten, type Recipe, RECIPES, type Step } from "./read-recipes.ts";

/** What a block may hold in place of a number that only the command before it knows: the next storage step. */
const NUMBER = "<number>";

/**
 * Follows a recipe, proves the result, and then shows for each step the recipe calls forgotten that its absence is
 * noticed. The copy is left with the recipe followed, because the next one may build on it; only what still needs a hand
 * is taken back.
 *
 * @throws {@link ExpectedFailure} that names the recipe and the step.
 */
export function runRecipe(recipe: Recipe, copy: RepositoryCopy): void {
  const { name, steps, proof, forgotten, needsHand } = recipe;
  const before = keepState(copy);
  followSteps(steps, copy, name);
  for (const command of proof) {
    attempt(name, "proof", () => {
      runCommand(command, copy);
    });
  }
  const after = keepState(copy);
  for (const claim of forgotten) {
    returnTo(before, copy);
    attempt(name, `forgotten step ${String(claim.step)}`, () => {
      checkClaim(claim, recipe, copy);
    });
  }
  returnTo(needsHand ? before : after, copy);
}

/** Follows the steps of a recipe and proves nothing, for those that a later recipe builds on. */
export function followSteps(steps: readonly Step[], copy: RepositoryCopy, name: string): void {
  let number: string | undefined;
  for (const [index, actions] of steps.entries()) {
    for (const action of actions) {
      attempt(name, `step ${String(index + 1)}`, () => {
        number = act(action, copy, number);
      });
    }
  }
}

/** Does one action. Returns the number to put into the blocks after it, once a command has given one. */
function act(action: Action, copy: RepositoryCopy, number: string | undefined): string | undefined {
  if ("change" in action) {
    changeFiles(action.change, copy.folder, number);
    return number;
  }
  const output = runCommand(action.command, copy);
  const [, written] = /\/(\d{3})-[^/\s]+\.ts$/m.exec(output) ?? [];
  return written === undefined ? number : String(Number(written));
}

function changeFiles(change: Change, folder: string, number: string | undefined): void {
  const fill = (line: string): string => {
    if (number !== undefined) return line.replaceAll(NUMBER, number);
    if (!line.includes(NUMBER)) return line;
    throw new ExpectedFailure(
      `${change.path} needs ${NUMBER}, but no command before it named a new file like steps/012-name.ts. Put the ` +
        "command that makes the file in front, or correct the pattern in run-recipe.ts.",
    );
  };
  const filled = { ...change, before: change.before.map(fill), after: change.after.map(fill) };
  const isPattern = change.path.includes("*");
  const paths = isPattern ? globSync(change.path, { cwd: folder }) : [change.path];
  if (paths.length === 0) {
    throw new ExpectedFailure(`no file fits ${change.path}: correct the pattern after "+++".`);
  }
  for (const path of paths) {
    const target = join(folder, path);
    const text = existsSync(target) ? readFileSync(target, "utf8") : undefined;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, applyChange(filled, text, path));
  }
}

function runCommand(command: string, { run }: RepositoryCopy): string {
  const { status, output } = run("sh", "-c", command);
  if (status === 0) return output;
  throw new ExpectedFailure(`\`${command}\` failed:\n${output}`);
}

/**
 * Leaves one step out, follows the others up to the first that cannot work without it, and expects the command to fail
 * with its message.
 */
function checkClaim(
  { step, command, says }: Forgotten,
  { name, steps }: Recipe,
  copy: RepositoryCopy,
): void {
  try {
    followSteps(steps.with(step - 1, []), copy, name);
  } catch (error) {
    // A later step may be the first to notice: it cannot work without the one that is missing.
    if (!(error instanceof ExpectedFailure)) throw error;
  }
  const { status, output } = copy.run("sh", "-c", command);
  if (status !== 0 && inOneLine(output).includes(inOneLine(says))) return;
  const what = status === 0 ? "nothing turned red" : "it failed with another message";
  throw new ExpectedFailure(
    `\`${command}\` should say \`${says}\`, but ${what}. Correct the sentence, or repair the check:\n${output}`,
  );
}

/** Tools break their lines where the window ends, and the document where a line is full. */
function inOneLine(text: string): string {
  return text.replace(/\s+/g, " ");
}

/** Names the recipe and the place in front of whatever goes wrong there. */
function attempt(name: string, place: string, work: () => void): void {
  try {
    work();
  } catch (error) {
    if (!(error instanceof ExpectedFailure)) throw error;
    throw new ExpectedFailure(`${RECIPES}, "${name}", ${place}: ${error.message}`, {
      cause: error,
    });
  }
}

/** Remembers every file of the copy as a tree of Git, which costs a moment and needs no commit. Returns its id. */
function keepState({ run }: RepositoryCopy): string {
  succeed(run("git", "add", "--all"));
  return succeed(run("git", "write-tree")).trim();
}

/** Puts every file back, also those that are new since. What Git ignores stays: packages and what a build wrote. */
function returnTo(tree: string, copy: RepositoryCopy): void {
  keepState(copy); // because Git removes only the files it knows
  succeed(copy.run("git", "read-tree", "--reset", "-u", tree));
}
