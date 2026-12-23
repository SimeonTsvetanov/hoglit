// `pnpm new:module <layer.name>`: writes the first draft of a module that docs/architecture/modules.mjs names.
import { spawnSync } from "node:child_process";
import { draftModule } from "./scaffold/module-draft.ts";
import { readModuleId, readModulePlan } from "./scaffold/module-plan.ts";
import { openRepository, writeDraft } from "./scaffold/repository.ts";
import { endWith } from "./shared/expected-failure.ts";

try {
  const root = process.cwd();
  const files = openRepository(root);
  const id = readModuleId(process.argv.slice(2));
  const draft = draftModule(id, await readModulePlan(root, files), files);
  process.stdout.write(await writeDraft(root, draft));
  // The documents list every module that is built, so they are out of date from this moment on.
  // A program of its own, because it reads the words of its own command line.
  const { status } = spawnSync(process.execPath, ["scripts/generate/main.ts"], {
    stdio: "inherit",
  });
  process.exitCode = status ?? 1;
} catch (error) {
  endWith(error);
}
