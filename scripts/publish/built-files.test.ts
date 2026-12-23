import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp, describeFile, readBuild } from "./built-files.ts";

describe("describeFile", () => {
  it.each([
    ["/index.html", "/"],
    ["/help/index.html", "/help/"],
    ["/help.html", "/help"],
    ["/assets/index-B1.js", "/assets/index-B1.js"],
  ])("knows that %s is served at %s", (path, address) => {
    expect(describeFile(path, Buffer.from("a")).address).toBe(address);
  });

  it.each(["/a b.png", "/a#b.png", "/100%.png", "/таралеж.png"])(
    "refuses %s, whose address would be another",
    (path) => {
      expect(() => describeFile(path, Buffer.from("a"))).toThrow(`${path} has a sign`);
    },
  );

  // Worked out by hand: printf 'text/css; charset=utf-8\n.a{}' | sha256sum | cut -c1-32
  it("makes the hash of the type and the content", () => {
    expect(describeFile("/a.css", Buffer.from(".a{}")).hash).toBe(
      "4f03e4034147500f35f537c65339d690",
    );
  });
});

describe("readBuild", () => {
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "built-"));
  });
  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  it("finds every file, also in the folders, in the order of the alphabet", () => {
    mkdirSync(join(folder, "assets"));
    for (const path of ["index.html", "assets/b.js", "icon.svg"]) {
      writeFileSync(join(folder, path), path);
    }
    const files = readBuild(folder);
    expect(files.map(({ path }) => path)).toEqual(["/assets/b.js", "/icon.svg", "/index.html"]);
    expect(files.map(({ content }) => Buffer.from(content).toString())).toEqual([
      "assets/b.js",
      "icon.svg",
      "index.html",
    ]);
  });

  it("does not take a folder without a page for a build", () => {
    expect(() => readBuild(folder)).toThrow(
      "correct BUILD_FOLDER in scripts/publish/built-files.ts",
    );
  });
});

describe("buildApp", () => {
  it("builds first, so a build that somebody left behind is never published", () => {
    const root = mkdtempSync(join(tmpdir(), "repository-"));
    try {
      mkdirSync(join(root, "app/dist"), { recursive: true });
      writeFileSync(join(root, "app/dist/index.html"), "left behind");
      writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: [app]\n");
      writeFileSync(join(root, "package.json"), "{}");
      const build = "node -e \"fs.writeFileSync('dist/index.html', 'just built')\"";
      writeFileSync(
        join(root, "app/package.json"),
        JSON.stringify({ name: "@app/app", scripts: { build } }),
      );
      const [page] = buildApp(root);
      expect(Buffer.from(page?.content ?? []).toString()).toBe("just built");
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});
