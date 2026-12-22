import { describe, expect, it } from "vitest";
import { describePackage, parseListing } from "./installed-packages.ts";

describe("parseListing", () => {
  it("gives every folder the licence it is listed under", () => {
    const output = JSON.stringify({
      MIT: [{ name: "twice", versions: ["1.0.0", "2.0.0"], paths: ["/twice-1", "/twice-2"] }],
      ISC: [{ name: "once", versions: ["1.0.0"], paths: ["/once"] }],
    });

    expect(parseListing(output)).toEqual([
      { licence: "MIT", folder: "/twice-1" },
      { licence: "MIT", folder: "/twice-2" },
      { licence: "ISC", folder: "/once" },
    ]);
  });

  it.each([
    { name: "nothing, as after a failed pnpm", output: "", message: "is not JSON" },
    { name: "a sentence instead of a list", output: "No licenses found", message: "is not JSON" },
    { name: "another JSON value", output: "[]", message: "is not a JSON object" },
    { name: "a list without packages", output: "{}", message: "pnpm install" },
    { name: "a licence without packages", output: '{"MIT":{}}', message: "without packages" },
    { name: "a package without paths", output: '{"MIT":[{}]}', message: "without paths" },
    { name: "a path that is no text", output: '{"MIT":[{"paths":[1]}]}', message: "without paths" },
  ])("refuses $name", ({ output, message }) => {
    expect(() => parseListing(output)).toThrow(message);
  });
});

describe("describePackage", () => {
  const listed = { licence: "MIT", folder: "/some-package" };

  it("takes name and version from the package and the licence from the list", () => {
    const manifest = JSON.stringify({ name: "some-package", version: "1.2.3", license: "other" });

    expect(describePackage(listed, manifest)).toEqual({
      name: "some-package",
      version: "1.2.3",
      licence: "MIT",
      platformBound: false,
    });
  });

  it.each([{ os: ["linux"] }, { cpu: ["x64"] }])("knows a package bound by %o", (limits) => {
    const manifest = JSON.stringify({ name: "binary", version: "1.0.0", ...limits });

    expect(describePackage(listed, manifest).platformBound).toBe(true);
  });

  it.each([
    { name: "without a name", manifest: '{"version":"1.0.0"}' },
    { name: "without a version", manifest: '{"name":"some-package"}' },
    { name: "that is not JSON", manifest: "{" },
  ])("refuses a package.json $name and says where it is", ({ manifest }) => {
    expect(() => describePackage(listed, manifest)).toThrow("/some-package");
  });
});
