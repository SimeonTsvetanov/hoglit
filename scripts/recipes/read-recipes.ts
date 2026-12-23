// Reads the recipes out of docs/EXTENDING.md, whose first paragraphs explain the form. What a reader follows and what the
// test does are the same lines, so the document cannot say something that does not work. What is not understood here is
// therefore refused and never skipped: a skipped block would be followed by a reader, and tried by nobody.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { type Change, readChange } from "./change.ts";

/** Where the recipes are, as the messages name it. */
export const RECIPES = "docs/EXTENDING.md";

/** One thing to do: a line for the shell, or a change of a file. */
export type Action = { readonly command: string } | { readonly change: Change };

/** A numbered step: the blocks of code under it, in their order. */
export type Step = readonly Action[];

/** What the document says will happen to somebody who leaves out one step. */
export interface Forgotten {
  /** The number of the step, from 1. */
  readonly step: number;
  /** The command that then fails. */
  readonly command: string;
  /** What it prints, or a part of that. */
  readonly says: string;
}

/** How one more piece of a kind is added. */
export interface Recipe {
  /** Its heading, such as `A settings section`. */
  readonly name: string;
  readonly steps: readonly Step[];
  /** The commands that have to pass at the end. */
  readonly proof: readonly string[];
  readonly forgotten: readonly Forgotten[];
  /** Whether a person still has something to do, so that the checks of the whole repository cannot pass yet. */
  readonly needsHand: boolean;
}

/** The parts of a recipe: their names in bold, each at the beginning of a line. */
const PART = /^\*\*(When|Step \d+|Proof|By hand|Forgotten)\.\*\*/m;
/** A block as it is read. No line in it begins like a block, so that a forgotten end does not join two of them. */
const BLOCK = /^```(\w+)\n((?:(?![ \t]*(?:```|~~~)).*\n)*)```$/gm;
/** What else Markdown shows as code: the marks anywhere, such as in a quote or a list, and a line set in by four. */
const OTHER_CODE = /```|~~~|^(?: {4}|\t)/m;
const CLAIM = /^Without step (\d+), (.+?) says: (.+)$/;
const CLAIM_FORM = "Without step 1, <command> says: <its message>";

/** A block of code in a part. */
interface Block {
  /** The word that Markdown wants after the backticks. */
  readonly language: string;
  readonly code: string;
}

/**
 * Returns the recipes in the order of the document: everything with a heading of the third level under "The recipes".
 *
 * @throws {@link ExpectedFailure} when a recipe lacks a part or has one the test could not follow, or when a block stands
 * outside the recipes. The message names the place.
 */
export function readRecipes(document: string): readonly Recipe[] {
  const [, recipes = ""] = /^## The recipes\n(.*?)(?=^## |(?![^]))/ms.exec(document) ?? [];
  const [intro = "", ...sections] = recipes.split(/^### /m);
  const found = sections.map(readRecipe);
  if (found.length === 0) {
    throw new ExpectedFailure(
      `${RECIPES} has no recipe: each is a heading "### A …" under "## The recipes".`,
    );
  }
  // A reader would follow a block there too. A function, because `replace` gives a "$" in a string a meaning.
  readBlocks(
    document.replace(recipes, () => intro),
    `${RECIPES}, outside the recipes`,
    [],
  );
  const names = found.map(({ name }) => name);
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated === undefined) return found;
  throw recipeFailure(repeated, "is there twice. Join the two, or give one another heading.");
}

function readRecipe(section: string): Recipe {
  const [name = "", ...rest] = section.split("\n");
  const parts = readParts(name, rest.join("\n"));
  const blocksOf = (part: string, languages: readonly string[]): readonly Block[] =>
    readBlocks(parts.get(part) ?? "", placeOf(name, part), languages);
  for (const part of ["When", "Proof", "Forgotten"]) {
    if ((parts.get(part) ?? "").trim() !== "") continue;
    throw recipeFailure(name, `has nothing under **${part}.** Every recipe has the same parts.`);
  }
  // Both are sentences for a person: a block there would look like one that is tried.
  for (const part of ["When", "By hand"]) blocksOf(part, []);
  const stepOf = (part: string): Step =>
    readStep(blocksOf(part, ["sh", "diff"]), placeOf(name, part));
  const recipe = {
    name,
    steps: [...parts.keys()].filter(isStep).map(stepOf),
    proof: stepOf("Proof").map((action) => {
      if ("command" in action) return action.command;
      throw recipeFailure(name, "changes a file under **Proof.** Only a command proves something.");
    }),
    forgotten: blocksOf("Forgotten", ["text"]).flatMap(({ code }) => readClaims(code, name)),
    needsHand: parts.has("By hand"),
  };
  checkClaims(recipe);
  return recipe;
}

/** Splits a recipe at its parts, and refuses one that is there twice and steps that are not numbered 1, 2, 3. */
function readParts(name: string, body: string): ReadonlyMap<string, string> {
  const [before = "", ...pieces] = body.split(PART);
  if (before.trim() !== "") {
    throw recipeFailure(name, "has text above its first part. Begin it with **When.**");
  }
  const parts = new Map<string, string>();
  for (let index = 0; index < pieces.length; index += 2) {
    const part = pieces[index] ?? "";
    if (parts.has(part)) {
      throw recipeFailure(name, `has **${part}.** twice. Number the steps on, or join the two.`);
    }
    parts.set(part, pieces[index + 1] ?? "");
  }
  const steps = [...parts.keys()].filter(isStep);
  if (steps.length > 0 && steps.every((part, index) => part === `Step ${String(index + 1)}`)) {
    return parts;
  }
  throw recipeFailure(name, "needs steps numbered 1, 2, 3 …, each as **Step 1.**");
}

const isStep = (part: string): boolean => part.startsWith("Step ");

/** Returns the blocks of a part, and refuses one in another language or in a form that is not read. */
function readBlocks(text: string, place: string, languages: readonly string[]): readonly Block[] {
  const blocks = [...text.matchAll(BLOCK)].map(([, language = "", code = ""]) => ({
    language,
    code,
  }));
  if (OTHER_CODE.test(text.replace(BLOCK, ""))) {
    throw new ExpectedFailure(
      `${place}: a block here is not read. Begin it with \`\`\` and one word, such as \`\`\`sh, at the start of a line ` +
        "with nothing after it, and end it with a line that holds only ```.",
    );
  }
  const stray = blocks.find(({ language }) => !languages.includes(language));
  if (stray === undefined) return blocks;
  const instead =
    languages.length > 0
      ? `Use ${languages.join(" or ")}`
      : "Write a sentence, or move the block to a step";
  throw new ExpectedFailure(
    `${place}: a block of "${stray.language}" is neither done nor checked here. ${instead}.`,
  );
}

function readStep(blocks: readonly Block[], place: string): Step {
  const actions = blocks.flatMap(({ language, code }): Step =>
    language === "sh"
      ? readCommands(code).map((command) => ({ command }))
      : [{ change: readChange(code, place) }],
  );
  if (actions.length > 0) return actions;
  throw new ExpectedFailure(
    `${place}: there is no block of sh or diff, so nobody can check it. Add one, or join the sentence to another step.`,
  );
}

function readCommands(code: string): readonly string[] {
  return code
    .split("\n")
    .map((line) => line.replace(/\s+#.*$/, "").trim())
    .filter((line) => line !== "");
}

function readClaims(code: string, name: string): readonly Forgotten[] {
  const lines = code.split("\n").filter((line) => line.trim() !== "");
  return lines.map((line) => {
    const claim = CLAIM.exec(line);
    if (claim === null) {
      throw recipeFailure(
        name,
        `has a line under **Forgotten.** that is not read: "${line}". Write: ${CLAIM_FORM}`,
      );
    }
    const [, step, command = "", says = ""] = claim;
    return { step: Number(step), command, says };
  });
}

/** Refuses a recipe that does not say what a forgotten step leads to, or names a step it does not have. */
function checkClaims({ name, steps, forgotten }: Recipe): void {
  if (forgotten.length === 0) {
    throw recipeFailure(
      name,
      `does not say under **Forgotten.** what turns red: a block of text with the line: ${CLAIM_FORM}`,
    );
  }
  const wrong = forgotten.find(({ step }) => step < 1 || step > steps.length);
  if (wrong === undefined) return;
  throw recipeFailure(name, `has no step ${String(wrong.step)}, which **Forgotten.** speaks of.`);
}

/** Names a part in front of a message: `docs/EXTENDING.md, "A look", step 2`. */
function placeOf(name: string, part: string): string {
  return `${RECIPES}, "${name}", ${part.toLowerCase()}`;
}

function recipeFailure(name: string, problem: string): ExpectedFailure {
  return new ExpectedFailure(`${RECIPES}: the recipe "${name}" ${problem}`);
}
