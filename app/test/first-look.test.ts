// The script that chooses the look before the first paint, in the app as it ships. That nobody ever sees the other look is
// shown in a browser: tests/e2e/shipped/look.spec.ts.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { build } from "vite";
import { describe, expect, it, onTestFinished } from "vitest";
import { addFirstLook } from "../build/first-look.ts";
import { buildInMemory } from "./build-app.ts";
import { writeMadeUpFiles } from "./made-up-files.ts";

const APP_ROOT = join(import.meta.dirname, "..");
const TAG = /<script src="\/(assets\/first-look-[\w-]+\.js)"><\/script>/;

describe("the first look", async () => {
  const files = await buildInMemory({ root: APP_ROOT });
  const page = files.get("index.html") ?? "";
  const [tag = "", path = ""] = TAG.exec(page) ?? [];
  const script = files.get(path) ?? "";

  /** Runs the script on a page of the day, at this moment, with this copy of the choice, and returns what it has done. */
  function runAt(now: string, copy: string | null = null) {
    const dataset = { look: "glass" };
    const colours: string[] = [];
    const meta = { setAttribute: (_name: string, colour: string) => colours.push(colour) };
    const context = createContext({
      Date: class extends Date {
        constructor() {
          super(now);
        }
        override getTimezoneOffset = () => 0; // a zone without a city: the sun of the equator
      },
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: "UTC" }) }) },
      document: {
        documentElement: { dataset },
        querySelector: () => meta,
        addEventListener: () => undefined,
      },
      localStorage: { getItem: () => copy },
      setInterval: () => 0, // that it follows the evening is shown in a browser
      clearInterval: () => undefined,
      getComputedStyle: () => ({ getPropertyValue: () => ` colour of ${dataset.look}` }),
    });
    runInContext(script, context);
    return { look: dataset.look, colours };
  }

  it("stands behind the style files, and the page waits for it", () => {
    // Without `type="module"`, `async` or `defer`: each of them would let the browser paint first.
    expect(tag).not.toBe("");
    expect(page.lastIndexOf('rel="stylesheet"')).toBeGreaterThan(0);
    expect(page.indexOf(tag)).toBeGreaterThan(page.lastIndexOf('rel="stylesheet"'));
    expect(page.indexOf(tag)).toBeLessThan(page.indexOf("</head>"));
  });

  it("is one small file that asks for no other", () => {
    expect(script).not.toMatch(/\bimport\b|\bexport\b|\bfetch\b/);
    expect(script.length).toBeGreaterThan(1_000);
    expect(script.length).toBeLessThan(20_000);
  });

  it("changes the look and the colour of the phone in the evening, and nothing by day", () => {
    expect(runAt("2026-12-23T22:00:00Z")).toEqual({ look: "dusk", colours: ["colour of dusk"] });
    expect(runAt("2026-12-23T12:00:00Z")).toEqual({ look: "glass", colours: [] });
  });

  it("shows what the reader has chosen at any hour, and follows the day when it does not know the word", () => {
    expect(runAt("2026-12-23T22:00:00Z", "glass").look).toBe("glass");
    expect(runAt("2026-12-23T12:00:00Z", "dusk").look).toBe("dusk");
    expect(runAt("2026-12-23T22:00:00Z", "aurora").look).toBe("dusk");
  });

  it("alone knows the time zones, so that the app does not carry the table a second time", () => {
    // The room of the hedgehog asks for the sun by itself, and so does the door before it, which shares the table with it. They are later
    // parts: only who opens the room loads the table again, and only once.
    const isBeforeRoom = (name: string): boolean => name.startsWith("assets/burrow-");
    const all = [...files].filter(([, text]) => text.includes("Sofia 43 23"));
    expect(all.filter(([name]) => isBeforeRoom(name))).toHaveLength(1);
    const knowing = all.filter(([name]) => !isBeforeRoom(name));
    expect(knowing.map(([name]) => name)).toEqual([path]);
  });

  it("never asks where the reader is, and neither does the rest of the app", () => {
    const asking = [...files].filter(([, text]) => text.includes("geolocation"));
    expect(asking.map(([name]) => name)).toEqual([]);
  });
});

it("is also in a build that waits for changes (vite build --watch)", async () => {
  const root = writeMadeUpFiles({
    "index.html": "<!doctype html><html><head><title>Made up</title></head><body></body></html>",
  });
  const watcher = await build({
    root,
    configFile: false,
    logLevel: "silent",
    build: { watch: {} },
    plugins: [addFirstLook()],
  });
  if (!("close" in watcher)) throw new Error("Expected a watcher. Look at `watch` above.");
  onTestFinished(() => watcher.close());
  await new Promise<void>((resolve, reject) => {
    watcher.on("event", (event) => {
      if (event.code === "END") resolve();
      if (event.code === "ERROR") reject(event.error);
    });
  });
  const [, path = "no script"] =
    TAG.exec(readFileSync(join(root, "dist/index.html"), "utf8")) ?? [];
  expect(existsSync(join(root, "dist", path))).toBe(true);
});
