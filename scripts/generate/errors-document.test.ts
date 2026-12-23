import { coreContracts } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { renderErrors } from "./errors-document.ts";

const FOLDER = "packages/core/src/contracts";
const CONTRACTS = { folder: FOLDER, manifest: coreContracts, kinds: [] };
const NOT_WRITTEN = "**not written yet**";

/** Renders the document with these word files of `core.contracts`. */
const renderWith = (files: Readonly<Record<string, string>>): string =>
  renderErrors([CONTRACTS], new Map(Object.entries(files)));

describe("docs/ERRORS.md", () => {
  it("shows the sentence and the next step of a code in each language", () => {
    const document = renderWith({
      [`${FOLDER}/words/en.json`]: JSON.stringify({
        "error.RECORD_DAMAGED.sentence": "It is damaged.",
        "error.RECORD_DAMAGED.nextStep": "Add it again.",
      }),
      [`${FOLDER}/words/bg.json`]: JSON.stringify({
        "error.RECORD_DAMAGED.sentence": "Повредено е.",
        "error.RECORD_DAMAGED.nextStep": "Добавете го отново.",
      }),
    });

    expect(document).toContain(
      "| `RECORD_DAMAGED` | `core.contracts` | en | It is damaged. | Add it again. |\n" +
        "| `RECORD_DAMAGED` | `core.contracts` | bg | Повредено е. | Добавете го отново. |",
    );
  });

  it.each([
    { name: "a word file", files: {} },
    { name: "a key", files: { [`${FOLDER}/words/en.json`]: "{}" } },
    {
      name: "a text",
      files: { [`${FOLDER}/words/en.json`]: '{"error.RECORD_NEWER.sentence":" "}' },
    },
    {
      name: "a word that is a text",
      files: { [`${FOLDER}/words/en.json`]: '{"error.RECORD_NEWER.nextStep":5}' },
    },
  ])("says so when $name is not written yet", ({ files }) => {
    expect(renderWith(files)).toContain(
      `| \`RECORD_NEWER\` | \`core.contracts\` | en | ${NOT_WRITTEN} | ${NOT_WRITTEN} |`,
    );
  });

  it("says the same of a code whose owner is not built yet", () => {
    expect(renderWith({})).toContain(
      `| \`STORAGE_FULL\` | \`platform.storage\` | bg | ${NOT_WRITTEN}`,
    );
  });

  it("refuses a word file that is no JSON object, and names it", () => {
    expect(() => renderWith({ [`${FOLDER}/words/en.json`]: "{" })).toThrow(
      `${FOLDER}/words/en.json is not JSON: write it as { "key": "text" }`,
    );
  });
});
