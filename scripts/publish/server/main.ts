// The command behind `pnpm publish:server`. How and why: docs/STACK.md, "The server".
//   (no option)  publishes the code of the server and proves that it answers; needs the two settings of settings.ts
//   --set-up     creates the database when there is none, applies new migrations, uploads; needs a token that may edit databases
//   --dry-run    prints what would be sent, and asks nobody
//   --check      only asks the live server; needs no settings
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { endWith } from "../../shared/expected-failure.ts";
import { bundleServer } from "./bundle.ts";
import { carryOutServer } from "./carry-out.ts";
import { readConfiguration } from "./configuration.ts";
import { readMigrations } from "./database.ts";

const FOLDER = join(fileURLToPath(new URL("../../../", import.meta.url)), "edge");

try {
  const configuration = readConfiguration(FOLDER);
  await carryOutServer(process.argv.slice(2).join(" "), {
    environment: process.env,
    bundle: () => bundleServer(join(FOLDER, configuration.main)),
    configuration,
    migrations: readMigrations(join(FOLDER, configuration.d1_databases[0].migrations_dir)),
    fetch,
    clock: { now: () => performance.now(), wait: setTimeout },
    print: (text) => process.stdout.write(text),
  });
} catch (error) {
  endWith(error);
}
