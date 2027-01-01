// The command behind `pnpm publish:app` and `pnpm publish:check`. It always builds the app itself, so what it publishes or
// compares is the code that lies here. How and why: docs/STACK.md, "Publishing the app".
//   (no option)  publishes the app and proves it; needs the two settings of settings.ts
//   --dry-run    prints what would be sent, and asks nobody
//   --check      only the live check (live-check.ts); needs no settings
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { endWith } from "../shared/expected-failure.ts";
import { buildApp } from "./built-files.ts";
import { carryOut } from "./carry-out.ts";
import { describeApp } from "./target.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

try {
  await carryOut(process.argv.slice(2).join(" "), {
    target: describeApp(),
    environment: process.env,
    build: () => buildApp(ROOT),
    fetch,
    clock: { now: () => performance.now(), wait: setTimeout },
    print: (text) => process.stdout.write(text),
  });
} catch (error) {
  endWith(error);
}
