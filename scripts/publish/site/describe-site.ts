// The website as it is published: where it stands, how it is built, and what is sent with it.
import { join } from "node:path";
import { APP, type AppFacts } from "../../../app.config.ts";
import { runIn, succeed } from "../../shared/repository-copy.ts";
import { type BuiltFile, readBuild } from "../built-files.ts";
import { SITE_WORKER_NAME, type Target } from "../target.ts";
import { SITE_HEADER_RULES } from "./site-headers.ts";

/** Where `scripts/public/` writes the website. */
const BUILD_FOLDER = "site/dist";

/** Returns the website as it is published. */
export function describeSite({ domain }: Pick<AppFacts, "domain"> = APP): Target {
  return {
    worker: SITE_WORKER_NAME,
    address: `https://${domain}/`,
    rules: SITE_HEADER_RULES,
    command: "pnpm publish:site",
  };
}

/**
 * Builds the website so that search engines may list it, and returns its files.
 *
 * @param root - The root of the repository.
 * @throws {@link ExpectedFailure} when the build fails, or one of its files cannot be published.
 */
export function buildSite(root: string): readonly BuiltFile[] {
  succeed(runIn(root, process.execPath, ["scripts/public/main.ts", "--site", "--public"]));
  return readBuild(join(root, BUILD_FOLDER));
}
