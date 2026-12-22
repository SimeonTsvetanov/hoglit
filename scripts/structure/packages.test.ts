import { describe, expect, it } from "vitest";
import { packageOf, readWorkspace } from "./packages.ts";

function read(manifest: object): ReturnType<typeof readWorkspace> {
  return readWorkspace(new Map([["packages/core/package.json", JSON.stringify(manifest)]]));
}

describe("readWorkspace", () => {
  it("knows every door by the name an import uses", () => {
    const { packages } = read({
      name: "@app/core",
      exports: { ".": "./src/index.ts", "./contracts": "./src/contracts/index.ts" },
    });

    expect(packages).toEqual([
      {
        name: "@app/core",
        folder: "packages/core",
        doors: new Map([
          ["@app/core", "packages/core/src/index.ts"],
          ["@app/core/contracts", "packages/core/src/contracts/index.ts"],
        ]),
      },
    ]);
  });

  it("gives a package without exports no door", () => {
    expect(read({ name: "@app/app" }).packages[0]?.doors.size).toBe(0);
  });

  it("collects the outside packages, whatever they are needed for", () => {
    const { outsidePackages } = read({
      name: "@app/core",
      dependencies: { zod: "4.6.7" },
      devDependencies: { vite: "~8.4.5" },
      peerDependencies: { react: "^19.3.1" },
      optionalDependencies: { fsevents: "*" },
    });

    expect(outsidePackages).toEqual(new Set(["zod", "vite", "react", "fsevents"]));
  });

  it.each([
    "workspace:@app/platform@^",
    "link:../platform",
    "file:../platform",
    "../platform",
    "/repository/packages/platform",
  ])("does not take our own code at %s for an outside package", (version) => {
    const { outsidePackages } = read({ name: "@app/core", dependencies: { hidden: version } });

    expect(outsidePackages.size).toBe(0);
  });

  it.each([
    { name: "a pattern", exports: { "./*": "./src/*" } },
    { name: "a pattern for one file", exports: { "./*": "./src/index.ts" } },
    { name: "a name without a dot", exports: { contracts: "./src/index.ts" } },
    { name: "a condition", exports: { ".": { import: "./src/index.ts" } } },
    { name: "a file of another package", exports: { ".": "../platform/src/index.ts" } },
    { name: "a single text", exports: "./src/index.ts" },
  ])("refuses $name as a door and names the file to repair", ({ exports }) => {
    expect(() => read({ name: "@app/core", exports })).toThrow(
      /"exports" in packages\/core\/package\.json .* Name every door by itself/,
    );
  });

  it("refuses a package without a name", () => {
    expect(() => read({})).toThrow('packages/core/package.json has no "name": give it one');
  });
});

describe("packageOf", () => {
  it("does not take a folder for another one that starts with the same letters", () => {
    const { packages } = read({ name: "@app/core" });

    expect(packageOf("packages/core/src/a.ts", packages)?.name).toBe("@app/core");
    expect(packageOf("packages/core-extra/src/a.ts", packages)).toBeUndefined();
  });
});
