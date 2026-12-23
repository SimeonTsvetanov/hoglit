// docs/ERRORS.md: every failure a reader can meet, with its words in every language of the app.
import { APP_LANGUAGES, ERROR_CODES, errorWordKeys, type ErrorCode } from "@app/core/contracts";
import { parseObject } from "../shared/json.ts";
import { renderRow, renderTable } from "../shared/markdown.ts";
import type { BuiltModule } from "./built-modules.ts";
import { introduce } from "./parts.ts";

/** Stands where a word file or a key in it is still missing. */
const NOT_WRITTEN = "**not written yet**";

/**
 * Returns the whole document, in the order of `ERROR_CODES`.
 *
 * @param texts - The files of the repository, path → text; the word files among them are read.
 * @throws {@link ExpectedFailure} when a word file is not a JSON object.
 */
export function renderErrors(
  built: readonly BuiltModule[],
  texts: ReadonlyMap<string, string>,
): string {
  const introduction = introduce(
    "ERRORS — every failure a reader can meet",
    "The codes and their owners are in [`errors.ts`](../packages/core/src/contracts/errors.ts), the words in " +
      "`words/<language>.json` in the folder of the owner.",
  );
  // because Object.entries forgets which keys the object has
  const codes = Object.entries(ERROR_CODES) as [ErrorCode, string][];
  const rows = codes.flatMap(([code, owner]) => {
    const folder = built.find(({ manifest }) => manifest.id === owner)?.folder;
    return APP_LANGUAGES.map((language) => {
      const words =
        folder === undefined ? {} : readWords(`${folder}/words/${language}.json`, texts);
      return renderRow([`\`${code}\``, `\`${owner}\``, language, ...findTexts(code, words)]);
    });
  });
  const table = renderTable(
    ["Code", "Owner", "Language", "What happened", "What to do next"],
    rows,
  );
  return `${introduction}\n\n${table}\n`;
}

function readWords(
  path: string,
  texts: ReadonlyMap<string, string>,
): Readonly<Record<string, unknown>> {
  // A missing file is one that lacks all its keys; the document says so in the cell of each.
  return parseObject(texts.get(path) ?? "{}", {
    name: path,
    nextStep: 'write it as { "key": "text" }',
  });
}

function findTexts(code: ErrorCode, words: Readonly<Record<string, unknown>>): readonly string[] {
  const { sentence, nextStep } = errorWordKeys(code);
  return [sentence, nextStep].map((key) => {
    const text = words[key];
    return typeof text === "string" && text.trim() !== "" ? text : NOT_WRITTEN;
  });
}
