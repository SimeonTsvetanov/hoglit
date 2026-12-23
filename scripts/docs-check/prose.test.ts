import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readProse } from "./prose.ts";

/** Returns the words of the prose, without the spaces that stand for everything else. */
function readWords(path: string, text: string): string {
  return readProse(path, text).trim().replace(/\s+/g, " ");
}

describe("readProse", () => {
  it.each([
    { path: "a.md", text: "One.\n```ts\nconst a = 1;\n```\nTwo.", words: "One. Two." },
    { path: "a.md", text: "1. One.\n   ```bash\n   no\n   ```\n2. Two.", words: "1. One. 2. Two." },
    { path: "a.md", text: "~~~\nno\n```\nno\n~~~\nOne.", words: "One." },
    { path: "a.md", text: "````\n```\nno\n```\nno\n````\nOne.", words: "One." },
    { path: "a.md", text: "```\na ``` no\n```\nOne.", words: "One." },
    {
      path: "a.ts",
      text: "/**\n * One\n * two.\n */\nconst a = 1; // Three.",
      words: "One two. Three.",
    },
    { path: "a.ts", text: 'const a = "https://example.com"; /* One. */', words: "One." },
    { path: "a.ts", text: "const a = `// no`;\nconst b = /\\/\\/ no/; // One.", words: "One." },
    { path: "a.tsx", text: "const a = <p>no {/* One. */}</p>;", words: "One." },
    { path: "a.tsx", text: "const a = <p>// no</p>; // One.", words: "One." },
    { path: "a.tsx", text: "const a = <p><b>no</b> /* no */</p>;", words: "" },
    { path: "a.ts", text: "const a = [\n  // One.\n];", words: "One." },
    {
      path: "a.yml",
      text: "# One.\na: b#no # Two.\nc: https://example.com\nrun: pnpm exec -- no // no",
      words: "One. Two.",
    },
    { path: "a.yaml", text: "#One.\na: 1", words: "One." },
    { path: "a.sql", text: "-- One.\nSELECT '-- no'; --Two.", words: "One. Two." },
    { path: "a.sql", text: "/* One\n * two. */ SELECT 1 # no;", words: "One two." },
    { path: "a.jsonc", text: '{ "a": "https://no" } //One.', words: "One." },
    { path: "a.jsonc", text: '{ /* One. */ "a\\"/* no */": 1 }', words: "One." },
    { path: "a.json", text: '{ "a": "// no" }', words: "" },
  ])("finds the prose in $path: $text", ({ path, text, words }) => {
    expect(readWords(path, text)).toBe(words);
  });

  it("puts nothing but spaces in place of the rest, so every position stays the same", async () => {
    const anyText = fc.array(
      fc.constantFrom(
        "```",
        "\n",
        "//",
        "/*",
        "*/",
        " ",
        "#",
        "--",
        "`",
        '"',
        "word",
        "{",
        "}",
        "<p>",
        "</p>",
      ),
    );
    await fc.assert(
      fc.property(
        fc.constantFrom("a.md", "a.ts", "a.tsx", "a.yml", "a.sql", "a.jsonc", "a.json"),
        anyText,
        (path, parts) => {
          const text = parts.join("");
          const prose = readProse(path, text);

          expect(prose).toHaveLength(text.length);
          for (let at = 0; at < text.length; at += 1) {
            if (prose[at] !== " ") expect(prose[at]).toBe(text[at]);
            if (text[at] === "\n") expect(prose[at]).toBe("\n");
          }
        },
      ),
    );
  });
});
