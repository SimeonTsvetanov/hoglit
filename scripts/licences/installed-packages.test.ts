import { describe, expect, it } from "vitest";
import { ExpectedFailure } from "../shared/expected-failure.ts";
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

  it("accepts an empty list, because it is normal that nothing ships", () => {
    expect(parseListing("{}")).toEqual([]);
  });

  it("passes on what pnpm says when it failed", () => {
    const output =
      '{"error":{"code":"ERR_PNPM_LICENSES_NO_LOCKFILE","message":"No pnpm-lock.yaml"}}';

    expect(() => parseListing(output)).toThrow("pnpm failed: No pnpm-lock.yaml");
  });

  it.each([
    { name: "nothing, as when pnpm is missing", output: "", message: "is not JSON" },
    { name: "a sentence instead of a list", output: "No licenses found", message: "is not JSON" },
    { name: "another JSON value", output: "[]", message: "is not a JSON object" },
    { name: "a licence with something else than a list", output: '{"MIT":{}}', message: "MIT" },
    { name: "a licence without packages", output: '{"MIT":[]}', message: "names no packages" },
    { name: "a package that names no paths", output: '{"MIT":[{}]}', message: "without paths" },
    { name: "an empty list of paths", output: '{"MIT":[{"paths":[]}]}', message: "without paths" },
    { name: "a path that is no text", output: '{"MIT":[{"paths":[1]}]}', message: "without paths" },
  ])("refuses $name and says what to run", ({ output, message }) => {
    expect(() => parseListing(output)).toThrow(ExpectedFailure);
    expect(() => parseListing(output)).toThrow(message);
    expect(() => parseListing(output)).toThrow("run `pnpm -r licenses list --json`");
  });

  it("keeps the error of the JSON parser as the cause", () => {
    const cause: unknown = expect.any(SyntaxError);

    expect(() => parseListing("{")).toThrow(expect.objectContaining({ cause }));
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
    { name: "an empty list", limits: { os: [], cpu: [] } },
    { name: "null", limits: { os: null, cpu: null } },
  ])("does not take $name for a limit to one platform", ({ limits }) => {
    const manifest = JSON.stringify({ name: "tool", version: "1.0.0", ...limits });

    expect(describePackage(listed, manifest).platformBound).toBe(false);
  });

  it.each([
    { name: "without a name", manifest: '{"version":"1.0.0"}' },
    { name: "without a version", manifest: '{"name":"some-package"}' },
    { name: "that is not JSON", manifest: "{" },
  ])("refuses a package.json $name and says where it is and what to run", ({ manifest }) => {
    expect(() => describePackage(listed, manifest)).toThrow("/some-package");
    expect(() => describePackage(listed, manifest)).toThrow("pnpm install --force");
  });
});
