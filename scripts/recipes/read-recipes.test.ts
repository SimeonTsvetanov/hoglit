import { describe, expect, it } from "vitest";
import { readRecipes } from "./read-recipes.ts";

const CLAIM = "Without step 1, pnpm build says: no b.css";

const PARTS: Readonly<Record<string, string | undefined>> = {
  When: "The app gets another look.",
  "Step 1": "Its values.\n\n```sh\ncp a.css b.css   # a copy to begin with\n```\n",
  "Step 2": "Its name.\n\n```diff\n+++ looks.ts\n+b\n```\n",
  Proof: "\n\n```sh\npnpm build\npnpm lint\n```\n",
  Forgotten: `\n\n\`\`\`text\n${CLAIM}\n\`\`\`\n`,
};

/** Writes the part Forgotten with these lines in its block. */
const forgottenWith = (...lines: readonly string[]) => ({
  Forgotten: ["\n", "```text", ...lines, "```"].join("\n"),
});

/** Writes a document with one recipe, whose parts a test may replace, or leave out with `undefined`. */
function documentWith(own: Readonly<Record<string, string | undefined>> = {}): string {
  const parts = Object.entries({ ...PARTS, ...own }).flatMap(([part, text]) =>
    text === undefined ? [] : [`**${part}.** ${text}\n`],
  );
  return [
    "# EXTENDING",
    "",
    "## The recipes",
    "",
    "### A look",
    "",
    ...parts,
    "## Later",
    "### No",
  ].join("\n");
}

describe("a recipe", () => {
  it("has its steps, its proof and what happens to somebody who forgets a step", () => {
    expect(readRecipes(documentWith())).toEqual([
      {
        name: "A look",
        steps: [
          [{ command: "cp a.css b.css" }],
          [{ change: { path: "looks.ts", before: [], after: ["b"] } }],
        ],
        proof: ["pnpm build", "pnpm lint"],
        forgotten: [{ step: 1, command: "pnpm build", says: "no b.css" }],
        needsHand: false,
      },
    ]);
  });

  it("says when a person still has something to do", () => {
    const [recipe] = readRecipes(documentWith({ "By hand": "Translate it." }));
    expect(recipe?.needsHand).toBe(true);
  });

  it("keeps a sign and a word that only look like a comment, a part or the end of a claim", () => {
    const [recipe] = readRecipes(
      documentWith({
        "Step 1": "See **Proof.** below.\n\n```sh\necho a#b\n```\n",
        ...forgottenWith("Without step 1, pnpm build says: Vite says: no b.css"),
      }),
    );
    expect(recipe?.steps[0]).toEqual([{ command: "echo a#b" }]);
    expect(recipe?.forgotten).toEqual([
      { step: 1, command: "pnpm build", says: "Vite says: no b.css" },
    ]);
  });

  it("may say beside its block what nothing notices", () => {
    const Forgotten = `\nNothing notices a missing step 2.\n${forgottenWith(CLAIM).Forgotten}`;
    expect(readRecipes(documentWith({ Forgotten }))[0]?.forgotten).toHaveLength(1);
  });

  it("may be the last thing in the document", () => {
    const [document = ""] = documentWith().split("## Later");
    expect(readRecipes(document)).toEqual(readRecipes(documentWith()));
  });

  it.each([
    ["the reason to follow it", { When: undefined }, "has nothing under **When.**"],
    ["a proof", { Proof: undefined }, "has nothing under **Proof.**"],
    ["a claim about a forgotten step", { Forgotten: "Take care." }, "does not say under"],
    ["the step of a claim", forgottenWith("Without step 3, a says: b"), "has no step 3"],
    ["a claim that counts from 1", forgottenWith("Without step 0, a says: b"), "has no step 0"],
    ["a step in its numbers", { "Step 1": undefined }, "needs steps numbered 1, 2, 3"],
    ["a block in a step", { "Step 2": "Write its name." }, "step 2: there is no block"],
    [
      "a block that can be tried",
      { "Step 2": "\n\n```ts\nlet b;\n```" },
      'step 2: a block of "ts"',
    ],
    ["a command as proof", { Proof: "\n\n```diff\n+++ a\n+b\n```" }, "changes a file under"],
  ])("is refused without %s", (_, own, problem) => {
    expect(() => readRecipes(documentWith(own))).toThrow(problem);
    expect(() => readRecipes(documentWith(own))).toThrow("A look");
  });

  // A reader would follow each of these, and nothing had tried it. The good block beside it must not hide it.
  it.each([
    ["a title", '```sh title="a"\nls\n```'],
    ["a space after the word", "```sh \nls\n```"],
    ["an indent", "  ```sh\n  ls\n  ```"],
    ["other marks", "~~~sh\nls\n~~~"],
    ["no word", "```\nls\n```"],
    ["no end", "```sh\nls"],
    ["no end before the next one", "```sh\nls\n\n```sh\nls\n```"],
    ["a quote around it", "> ```sh\n> ls\n> ```"],
    ["a list around it", "- ```sh\n  ls\n  ```"],
    ["four spaces instead of marks", "    ls"],
  ])("is refused with a block that has %s", (_, block) => {
    const document = documentWith({ "Step 2": `\n\n\`\`\`sh\nls\n\`\`\`\n\n${block}\n` });
    expect(() => readRecipes(document)).toThrow('"A look", step 2: a block here is not read');
  });

  it.each([
    ["When", "```sh\nls\n```"],
    ["By hand", "```diff\n+++ a\n+b\n```"],
    ["Forgotten", `${forgottenWith(CLAIM).Forgotten}\n\n\`\`\`sh\nls\n\`\`\``],
  ])("is refused with a block under %s that nobody tries", (part, text) => {
    expect(() => readRecipes(documentWith({ [part]: `\n\n${text}\n` }))).toThrow(
      `"A look", ${part.toLowerCase()}: a block of "`,
    );
  });

  it.each([
    ["above the recipes", "## The recipes", "```sh\nls\n```\n\n## The recipes"],
    ["above the first recipe", "### A look", "```sh\nls\n```\n\n### A look"],
    ["below the recipes", "### No", "```sh\nls\n```"],
  ])("is refused with a block %s", (_, place, replacement) => {
    const document = documentWith().replace(place, replacement);
    expect(() => readRecipes(document)).toThrow('outside the recipes: a block of "sh"');
  });

  it("may have sentences above it", () => {
    const document = documentWith().replace("### A look", "They tell one story.\n\n### A look");
    expect(readRecipes(document)).toEqual(readRecipes(documentWith()));
  });

  it.each([
    "Without step 2 pnpm build says: the comma is missing",
    "without step 2, pnpm build says: the capital is missing",
    "Without step 2, pnpm build prints: another verb",
  ])("is refused with a claim that is not read, also beside a good one: %s", (line) => {
    expect(() => readRecipes(documentWith(forgottenWith(CLAIM, line)))).toThrow(
      `a line under **Forgotten.** that is not read: "${line}"`,
    );
  });

  it.each(["Step 1", "Proof", "Forgotten"])("is refused with **%s.** twice", (part) => {
    const text = PARTS[part] ?? "";
    const document = documentWith({ [part]: `${text}\n**${part}.** ${text}` });
    expect(() => readRecipes(document)).toThrow(`has **${part}.** twice`);
  });

  it("is refused with text above its first part, and when another has its name", () => {
    const above = documentWith().replace("### A look\n", "### A look\n\n```sh\nls\n```\n");
    expect(() => readRecipes(above)).toThrow("has text above its first part");
    const [start = "", recipe = ""] = documentWith().split(/(?=### A look)|(?=## Later)/);
    expect(() => readRecipes(start + recipe + recipe)).toThrow('"A look" is there twice');
  });

  it("has to be there: a document whose heading was renamed would pass with nothing tried", () => {
    expect(() => readRecipes("# EXTENDING\n\n## Recipes\n\n### A look\n")).toThrow("has no recipe");
  });
});
