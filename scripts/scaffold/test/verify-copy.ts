// `pnpm test:scaffold`: the whole of `pnpm verify` on a copy of this repository with one draft of everything in it.
import { copyRepository } from "../../shared/repository-copy.ts";
import { draftEverything } from "../draft-everything.ts";

const copy = copyRepository();
try {
  draftEverything(copy);
  const { status, output } = copy.run("pnpm", "verify");
  process.stdout.write(output);
  process.exitCode = status ?? 1;
} finally {
  copy.remove();
}
