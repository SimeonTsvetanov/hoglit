// `pnpm steps:record`: writes down each finished storage step that is not in the record yet. The last thing to do before a
// new step goes to `main`; `pnpm test` is red until then. It never changes a line that is there.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { format, resolveConfig } from "prettier";
import { endWith } from "../shared/expected-failure.ts";
import { addSteps, RECORD_FILE } from "./release-record.ts";
import { readReleaseRecord, readStepFiles } from "./step-files.ts";

try {
  const root = process.cwd();
  const before = readReleaseRecord(root);
  const after = addSteps(readStepFiles(root), before);
  const added = Object.keys(after.released).filter((file) => !(file in before.released));
  if (added.length > 0) {
    const filepath = join(root, RECORD_FILE);
    const settings = { ...(await resolveConfig(filepath)), filepath };
    writeFileSync(filepath, await format(JSON.stringify(after, null, 2), settings));
  }
  process.stdout.write(
    added.length > 0
      ? `steps:record: ${added.join(", ")} can never change again. Commit ${RECORD_FILE}.\n`
      : "steps:record: nothing to add\n",
  );
} catch (error) {
  endWith(error);
}
