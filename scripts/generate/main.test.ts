// Runs the real command in a small repository on disk. Its plan has the real modules, but its own finished waves.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MODULES } from "../../docs/architecture/modules.mjs";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));
const SETTINGS = fileURLToPath(new URL("../../structure.config.json", import.meta.url));
const PLAN = new URL("../../docs/architecture/modules.mjs", import.meta.url).href;
const TEXT = "packages/core/src/text";
const ARCHITECTURE = `By hand.
<!-- gen:mind -->
<!-- /gen:mind -->
<!-- gen:waves -->
<!-- /gen:waves -->
`;

// Each test starts the command several times, and every start loads the whole app.
vi.setConfig({ testTimeout: 30_000 });

describe("the generator", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "generate-"));
    cpSync(SETTINGS, join(folder, "structure.config.json"));
    write("package.json", '{"type":"module"}');
    write("docs/ARCHITECTURE.md", ARCHITECTURE);
    finishWaves(0);
    write("docs/architecture/mind-map.html", "<script>/*gen:data*/\n/*gen-end:data*/</script>");
  });

  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  function write(path: string, text: string): void {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }

  const read = (path: string): string => readFileSync(join(folder, path), "utf8");

  function run(...options: readonly string[]): {
    status: number | null;
    stdout: string;
    stderr: string;
  } {
    return spawnSync(process.execPath, [COMMAND, ...options], { cwd: folder, encoding: "utf8" });
  }

  /**
   * Writes the plan. Almost nothing is built here, so the number in the real plan would break these tests one day.
   *
   * @param listener - The one listener of `shell.recorder`, when the test needs another than the real plan has.
   */
  function finishWaves(count: number, listener?: string): void {
    const modules =
      listener === undefined
        ? "REAL"
        : `REAL.map((line) => (line.id === "shell.recorder" ? { ...line, hears: ["${listener}"] } : line))`;
    write(
      "docs/architecture/modules.mjs",
      `import { MODULES as REAL } from "${PLAN}";\nexport { LAYERS, WAVES } from "${PLAN}";\n` +
        `export const MODULES = ${modules};\nexport const FINISHED_WAVES = ${String(count)};`,
    );
  }

  /** Builds `core.text` as the plan describes it, but for the given fields. */
  function buildText(changes: Readonly<Record<string, unknown>> = {}): void {
    const planned = MODULES.find(({ id }) => id === "core.text");
    const { id, what, wave, needs } = { ...planned, ...changes };
    const manifest = JSON.stringify({ id, what, wave, needs });
    write(`${TEXT}/module.ts`, `export const coreText = ${manifest};`);
    write(`${TEXT}/index.ts`, 'export { coreText } from "./module.ts";');
  }

  it("writes every document, and then finds them up to date", () => {
    expect(run().stdout).toContain("wrote docs/MODULES.md, docs/EVENTS.md, docs/DATA.md");
    expect(read("docs/ARCHITECTURE.md")).toMatch(/^By hand\.\n<!-- gen:mind -->\n```mermaid/);
    expect(read("docs/architecture/mind-map.html")).toContain('"id":"core.contracts"');
    expect(run("--check")).toMatchObject({
      status: 0,
      stdout: "generate: every document is up to date\n",
    });
    expect(run().stdout).toBe("generate: nothing to write\n");
  });

  it("takes in a new module by itself: the documents are stale until they show it", () => {
    run();
    buildText();
    const before = read("docs/MODULES.md");
    const { status, stderr } = run("--check");

    expect(status).toBe(1);
    expect(stderr).toBe(
      "docs/MODULES.md, docs/architecture/mind-map.html: not what the code says any more. Run `pnpm generate` and " +
        "commit what it writes.\n",
    );
    expect(read("docs/MODULES.md")).toBe(before);
    run();
    expect(read("docs/MODULES.md")).toContain(`| \`core.text\` | [built](../${TEXT}/) |`);
  });

  it.each([{ options: [] }, { options: ["--check"] }])(
    "reports every difference from the plan at once and writes nothing, with options $options",
    ({ options }) => {
      buildText({ wave: 2, needs: ["core.sync"] });
      const { status, stderr } = run(...options);

      expect(status).toBe(1);
      expect(stderr).toContain("core.text: wave is 2 in the code and 1");
      expect(stderr).toContain("core.text: needs has core.sync in the code, but not in");
      expect(read("docs/ARCHITECTURE.md")).toBe(ARCHITECTURE);
    },
  );

  it("refuses a wave that is called finished while modules of it are not built", () => {
    buildText();
    finishWaves(1);
    const { status, stderr } = run("--check");

    expect(status).toBe(1);
    expect(stderr).toContain("core.locator is not built, although wave 1 is finished");
    expect(stderr).not.toContain("core.text");
  });

  it("refuses a listener that still waits for a wave that is finished", () => {
    const refusal =
      'shell.recorder hears "job.changed from wave 5": write "job.changed" in its line';

    finishWaves(4, "job.changed from wave 5");
    expect(run("--check").stderr).not.toContain(refusal);
    finishWaves(5, "job.changed from wave 5");
    expect(run("--check").stderr).toContain(refusal);
  });

  it.each([
    {
      name: "an option it does not know",
      change: () => undefined,
      options: ["--chekc"],
      message: 'The generator does not know "--chekc": run `pnpm generate`',
    },
    {
      name: "a folder that is not the root",
      change: () => {
        rmSync(join(folder, "structure.config.json"));
      },
      options: [],
      message: "There is no structure.config.json here: run `pnpm generate` at the root",
    },
    {
      name: "a plan that breaks a rule, here because platform may use nothing",
      change: () => {
        const settings = read("structure.config.json");
        const strict = settings.replace(/("name": "platform".*"mayImport": )\["core"\]/, "$1[]");
        write("structure.config.json", strict);
      },
      options: [],
      message: "platform.storage needs core.contracts, but platform may not use core",
    },
  ])("ends with a sentence, not a stack trace, on $name", ({ change, options, message }) => {
    change();
    const { status, stderr } = run(...options);

    expect(status).toBe(1);
    expect(stderr).toContain(message);
    expect(stderr).not.toContain("    at ");
  });
});
