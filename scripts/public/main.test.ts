// Runs the real command in a copy of all it reads, so that a test can change a fact the way a person does: in the file.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { COPIED_FILES } from "./site-files.ts";

const REPOSITORY = fileURLToPath(new URL("../..", import.meta.url));
const COPIED = [
  ...["app.config.ts", "package.json", "README.md", "design", "store", "scripts"],
  "app/src/shell/look/looks",
  "app/src/features/companion",
  ...Object.values(COPIED_FILES).filter((path) => path.startsWith("app/")),
];
/** The line of the facts file that a test changes. */
const TAGLINE = `tagline: "${APP.about.en.tagline}"`;
/** Files that are words, for people or for machines. */
const TEXT_FILE = /\.(html|txt|xml|css|svg|md|json)$/;

describe("the public layer", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "public-"));
    for (const path of COPIED) {
      cpSync(join(REPOSITORY, path), join(folder, path), { recursive: true });
    }
    // Without the website that somebody built here before.
    cpSync(join(REPOSITORY, "site"), join(folder, "site"), {
      recursive: true,
      filter: (path) => !path.endsWith("dist"),
    });
    symlinkSync(join(REPOSITORY, "node_modules"), join(folder, "node_modules"));
  });

  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  const read = (path: string): string => readFileSync(join(folder, path), "utf8");

  function run(...options: readonly string[]): {
    status: number | null;
    stdout: string;
    stderr: string;
  } {
    const command = join(folder, "scripts/public/main.ts");
    return spawnSync(process.execPath, [command, ...options], { cwd: folder, encoding: "utf8" });
  }

  /** Changes the facts file at the one place where a text stands. */
  function changeFact(from: string, to: string): void {
    const parts = read("app.config.ts").split(from);
    expect(parts, `${from} in app.config.ts`).toHaveLength(2);
    writeFileSync(join(folder, "app.config.ts"), parts.join(to));
  }

  it("leaves no trace of the old name and domain after a change of one line each", () => {
    changeFact(`"${APP.name}"`, '"Zebrix"');
    changeFact(`"${APP.domain}"`, '"zebrix.example"');
    expect(run("--write").status).toBe(0);
    expect(run("--site", "--public").status).toBe(0);

    const made = readdirSync(join(folder, "site/dist"), { recursive: true, encoding: "utf8" });
    const kept = readdirSync(join(folder, "store"), { recursive: true, encoding: "utf8" });
    const files = [
      "README.md",
      ...made.map((path) => `site/dist/${path}`),
      ...kept.map((path) => `store/${path}`),
    ];
    const old = new RegExp(APP.name, "i");
    expect(files.filter((path) => old.test(path))).toEqual([]);
    // The help and the news are the words of the app itself (app/src/features/), which are not made from the facts.
    const ofTheApp = /\/(?:help|whats-new)\/index\.html$/;
    const ours = files.filter((path) => TEXT_FILE.test(path) && !ofTheApp.test(path));
    expect(ours.filter((path) => old.test(read(path)))).toEqual([]);
    expect(read("site/dist/index.html")).toContain("Open Zebrix");
    expect(read("README.md")).toContain("# Zebrix");
  });

  it.each(["--check", "--write", "--site"])("stops %s on a store text over the limit", (option) => {
    changeFact(TAGLINE, 'tagline: "ebooks and audiobooks for everyone"');
    const { status, stderr } = run(option);

    expect(status).toBe(1);
    expect(stderr).toContain("store/en/title.txt would have ");
    expect(stderr).not.toContain("    at ");
    expect(existsSync(join(folder, "site/dist"))).toBe(false);
  });

  it("finds a stale text, names the command that repairs it and leaves the file alone", () => {
    expect(run("--check").status).toBe(0);
    const before = read("store/en/title.txt");
    changeFact(TAGLINE, 'tagline: "all books"');
    const { status, stderr } = run("--check");

    expect(status).toBe(1);
    expect(stderr).toMatch(/^store\/en\/title\.txt: not what .*`pnpm public:write`/);
    expect(read("store/en/title.txt")).toBe(before);
    expect(run("--write").stdout).toContain("up to date: store/en/title.txt");
    expect(read("store/en/title.txt")).toContain("all books");
    expect(run("--write").stdout).toBe("public: nothing to write\n");
  });

  it("hides the website from search engines unless it is told to build it for the public", () => {
    expect(run("--site").stdout).toContain("hidden from search engines");
    expect(read("site/dist/index.html")).toContain("noindex");
    expect(run("--site", "--public").status).toBe(0);
    expect(read("site/dist/index.html")).not.toContain("noindex");
  });

  it("finds a store text that nobody makes any more, and removes it", () => {
    mkdirSync(join(folder, "store/xx"));
    writeFileSync(join(folder, "store/xx/title.txt"), "An old name\n");
    const { status, stderr } = run("--check");

    expect(status).toBe(1);
    expect(stderr).toMatch(/^store\/xx\/title\.txt: not what .*`pnpm public:write`/);
    expect(run("--write").status).toBe(0);
    expect(existsSync(join(folder, "store/xx/title.txt"))).toBe(false);
    expect(run("--check").status).toBe(0);
  });

  it("builds the whole website anew: nothing old stays, every copied file is there", () => {
    mkdirSync(join(folder, "site/dist"));
    writeFileSync(join(folder, "site/dist/old.html"), "An old page");
    expect(run("--site").status).toBe(0);

    expect(existsSync(join(folder, "site/dist/old.html"))).toBe(false);
    const missing = Object.keys(COPIED_FILES).filter(
      (path) => !existsSync(join(folder, "site/dist", path)),
    );
    expect(missing).toEqual([]);
    expect(read("site/dist/steps.js")).toContain("wheel");
    // The look comes first and the website's own styles after it.
    const styles = read("site/dist/site.css");
    expect(styles.indexOf("--text-body:")).toBeGreaterThan(-1);
    expect(styles.indexOf("@layer base {")).toBeGreaterThan(styles.indexOf("--text-body:"));
  });

  it("leaves the last good website alone when a build fails", () => {
    expect(run("--site").status).toBe(0);
    const before = readdirSync(join(folder, "site/dist"), { recursive: true });
    const [picture = ""] = Object.values(COPIED_FILES).filter((path) => path.endsWith(".svg"));
    rmSync(join(folder, picture));
    const { status, stderr } = run("--site");

    expect(status).toBe(1);
    expect(stderr).toContain(`There is no ${picture} here`);
    expect(readdirSync(join(folder, "site/dist"), { recursive: true })).toEqual(before);
  });

  it.each([
    { name: "no option", options: [], change: "", message: 'does not know ""' },
    { name: "a misspelt option", options: ["--site", "--pubilc"], change: "", message: "--pubilc" },
    {
      name: "a missing style file",
      options: ["--site"],
      change: "design/tokens.css",
      message: "There is no design/tokens.css here",
    },
  ])("ends with a sentence, not a stack trace, on $name", ({ options, change, message }) => {
    if (change !== "") rmSync(join(folder, change));
    const { status, stderr } = run(...options);

    expect(status).toBe(1);
    expect(stderr).toContain(message);
    expect(stderr).not.toContain("    at ");
  });
});
