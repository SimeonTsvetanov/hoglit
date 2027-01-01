// The command behind `pnpm publish:site`. How and why: docs/STACK.md, "Publishing the website".
//   (no option)  publishes the website and proves it, then leads `www` there; needs the two settings of settings.ts
//   --dry-run    prints what would be sent, and asks nobody
//   --check      only compares the live website with this build; needs no settings
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { endWith } from "../../shared/expected-failure.ts";
import { carryOut } from "../carry-out.ts";
import { closeWorkersDev } from "../cloudflare.ts";
import { buildSite, describeSite } from "./describe-site.ts";
import { settleWww } from "./www.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

try {
  const target = describeSite();
  const clock = { now: () => performance.now(), wait: setTimeout };
  await carryOut(process.argv.slice(2).join(" "), {
    target,
    environment: process.env,
    build: () => buildSite(ROOT),
    fetch,
    clock,
    print: (text) => process.stdout.write(text),
    afterwards: async (ask, say) => {
      await closeWorkersDev(ask, target.worker);
      await settleWww({ ask, fetch, clock, siteAddress: target.address, say });
    },
  });
} catch (error) {
  endWith(error);
}
