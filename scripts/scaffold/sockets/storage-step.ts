// The socket for storage steps: one move of the stored records to their next version.
import { ExpectedFailure } from "../../shared/expected-failure.ts";
import { addToList } from "../add-line.ts";
import type { RepositoryFiles } from "../draft.ts";
import { toCamelCase } from "../names.ts";
import type { Socket } from "../socket.ts";
import { fillTemplate } from "../template.ts";

const FOLDER = "packages/platform/src/storage/steps";
const LIST = `${FOLDER}/list.ts`;
const LIST_TEST = `${FOLDER}/list.test.ts`;

/** Drafts the next storage step. It touches no kind of record yet, so its saved copy is empty. */
export const storageStep: Socket = {
  name: "storage-step",
  what: "a new kind of record, or a new meaning of an old one",
  example: "add-word",
  draft: (name, files) => {
    const number = findNextNumber(name, files);
    const digits = String(number).padStart(3, "0");
    const step = `${toCamelCase(name)}Step`;
    const values = { name, step, number: String(number), digits };
    return {
      name: `storage-step ${name}`,
      newFiles: {
        [`${FOLDER}/${digits}-${name}.ts`]: fillTemplate("storage-step/step.ts", values),
        [`${FOLDER}/${digits}-${name}.json`]: "{}",
        [`${FOLDER}/${digits}-${name}.test.ts`]: fillTemplate("storage-step/step.test.ts", values),
      },
      changedFiles: {
        // At the end of both lists, because the steps stand in the order of their numbers.
        ...addToList(files, {
          path: LIST,
          list: "STORAGE_STEPS",
          item: step,
          names: `{ ${step} }`,
          address: `./${digits}-${name}.ts`,
        }),
        ...addToList(files, {
          path: LIST_TEST,
          list: "SAVED_COPIES",
          item: `copy${digits}`,
          names: `copy${digits}`,
          address: `./${digits}-${name}.json`,
        }),
      },
      note: "When it is finished, `pnpm steps:record` locks it: from then on it never changes.",
    };
  },
};

/** Returns the number after the highest one, because the numbers have no gap. */
function findNextNumber(name: string, files: RepositoryFiles): number {
  const steps = files.list(FOLDER).filter((file) => /^\d{3}-.+\.ts$/.test(file));
  const twin = steps.find((file) => file.slice("000-".length) === `${name}.ts`);
  if (twin !== undefined) {
    throw new ExpectedFailure(
      `${FOLDER}/${twin} has that name already. Name the new step after what it does. Nothing was written.`,
    );
  }
  return Math.max(0, ...steps.map((file) => Number.parseInt(file, 10))) + 1;
}
