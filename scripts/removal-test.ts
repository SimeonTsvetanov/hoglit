// `pnpm test:removal [--tonight | <module id> …]`: removes each module that can be switched off, one at a time, from a copy of the
// repository, and checks that the rest still compiles, builds, passes its tests and opens. How: docs/STACK.md, "The
// removal test".
import { chooseModules, chooseTonight } from "./removal/choose-modules.ts";
import { loadModuleList } from "./removal/load-module-list.ts";
import { tryEach } from "./removal/try-each.ts";
import { endWith } from "./shared/expected-failure.ts";

const write = (text: string): void => {
  process.stdout.write(text);
};

try {
  const modules = await loadModuleList();
  const asked = process.argv.slice(2);
  const chosen = asked.includes("--tonight")
    ? chooseTonight(chooseModules([], modules), new Date())
    : chooseModules(asked, modules);
  write(
    `removal: ${String(chosen.length)} of ${String(modules.length)} modules, each from a copy of its own\n\n`,
  );
  tryEach(chosen, modules, { write });
} catch (error) {
  endWith(error);
}
