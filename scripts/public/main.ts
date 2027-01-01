// The command behind `pnpm public:write`, `pnpm public:check` and `pnpm site:build`: writes every public surface from the
// facts file, app.config.ts. It reads and writes files in the current folder; what they say is decided in surfaces.ts.
//   --write          writes the files kept in the repository: the head of README.md, store/, site/change-dates.json
//   --check          writes nothing, and fails when one of them is out of date
//   --site           the check, and then the website into site/dist; no search engine may list it
//   --site --public  the same website for the public: search engines may list it
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, posix, sep } from "node:path";
import { APP } from "../../app.config.ts";
import { endWith, ExpectedFailure } from "../shared/expected-failure.ts";
import { DATES_FILE, parseDates } from "./change-dates.ts";
import { README } from "./readme.ts";
import { renderAppPictures } from "./app-pictures.ts";
import { bundleScript, SITE_SCRIPT } from "./bundle-script.ts";
import { COPIED_FILES, COPIED_FOLDERS, STYLE_SOURCES } from "./site-files.ts";
import { STORE_FOLDER } from "./store-texts.ts";
import { renderKeptFiles, renderSite } from "./surfaces.ts";

/** Path → the text the file should have, or `undefined` for a file that should not be there. */
type StaleFiles = ReadonlyMap<string, string | undefined>;

const ROOT = process.cwd();
const SITE_FOLDER = "site/dist";

try {
  await carryOut(process.argv.slice(2).join(" "));
} catch (error) {
  endWith(error);
}

async function carryOut(options: string): Promise<void> {
  switch (options) {
    case "--write":
      writeStale();
      return;
    case "--check":
      refuseStale();
      say("every public text is up to date");
      return;
    case "--site":
      await buildSite(false);
      return;
    case "--site --public":
      await buildSite(true);
      return;
    default:
      throw new ExpectedFailure(
        `The public layer does not know "${options}": run \`pnpm public:write\`, \`pnpm public:check\` or ` +
          "`pnpm site:build`, the last one with `--public` when search engines may list the website.",
      );
  }
}

/** Returns the kept files that are not what the facts say any more. */
function findStale(): StaleFiles {
  const files = renderKeptFiles({
    facts: APP,
    readme: read(README),
    dates: existsSync(join(ROOT, DATES_FILE)) ? parseDates(read(DATES_FILE)) : {},
    today: new Date().toISOString().slice(0, 10),
  });
  return new Map([
    ...[...files].filter(([path, text]) => !existsSync(join(ROOT, path)) || read(path) !== text),
    ...listStoreTexts()
      .filter((path) => !files.has(path))
      .map((path) => [path, undefined] as const),
  ]);
}

/** Returns the store texts that are there, so that one nobody makes any more is found: it still says the old facts. */
function listStoreTexts(): readonly string[] {
  const folder = join(ROOT, STORE_FOLDER);
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".txt"))
    .map((path) => posix.join(STORE_FOLDER, ...path.split(sep)));
}

function writeStale(): void {
  const stale = findStale();
  for (const [path, text] of stale) {
    if (text === undefined) rmSync(join(ROOT, path));
    else write(path, text);
  }
  say(stale.size > 0 ? `brought up to date: ${listPaths(stale)}` : "nothing to write");
}

function refuseStale(): void {
  const stale = findStale();
  if (stale.size === 0) return;
  throw new ExpectedFailure(
    `${listPaths(stale)}: not what app.config.ts and site/pages/ say any more. Run \`pnpm public:write\` and commit what ` +
      "it changes.",
  );
}

async function buildSite(isPublic: boolean): Promise<void> {
  refuseStale();
  // Everything that can fail comes before the first change, so that a failed build leaves the last good website.
  const files = renderSite({ facts: APP, dates: parseDates(read(DATES_FILE)), isPublic });
  const pictures = renderAppPictures(read);
  const styles = STYLE_SOURCES.map(read).join("\n");
  [...Object.values(COPIED_FILES), ...Object.values(COPIED_FOLDERS)].forEach(refuseMissing);
  const script = await bundleScript(join(ROOT, SITE_SCRIPT.source));

  // Emptied first: a page that is no longer made would otherwise stay on the website.
  rmSync(join(ROOT, SITE_FOLDER), { recursive: true, force: true });
  for (const [path, text] of [...files, ...pictures]) write(`${SITE_FOLDER}/${path}`, text);
  write(`${SITE_FOLDER}/site.css`, styles);
  write(`${SITE_FOLDER}/${SITE_SCRIPT.path}`, script);
  for (const [path, source] of Object.entries(COPIED_FILES)) copy(source, `${SITE_FOLDER}/${path}`);
  for (const [path, source] of Object.entries(COPIED_FOLDERS)) {
    cpSync(join(ROOT, source), join(ROOT, SITE_FOLDER, path), { recursive: true });
  }
  say(
    `built ${SITE_FOLDER}, ${isPublic ? "for the public" : "hidden from search engines (`pnpm site:build --public` shows it)"}`,
  );
}

function read(path: string): string {
  refuseMissing(path);
  return readFileSync(join(ROOT, path), "utf8");
}

function write(path: string, text: string): void {
  mkdirSync(dirname(join(ROOT, path)), { recursive: true });
  writeFileSync(join(ROOT, path), text);
}

function copy(source: string, target: string): void {
  mkdirSync(dirname(join(ROOT, target)), { recursive: true });
  copyFileSync(join(ROOT, source), join(ROOT, target));
}

function refuseMissing(path: string): void {
  if (existsSync(join(ROOT, path))) return;
  throw new ExpectedFailure(
    `There is no ${path} here: run this at the root of the repository, after \`pnpm install\`. A file that was moved ` +
      "is named in scripts/public/.",
  );
}

function listPaths(files: StaleFiles): string {
  return [...files.keys()].join(", ");
}

function say(message: string): void {
  process.stdout.write(`public: ${message}\n`);
}
