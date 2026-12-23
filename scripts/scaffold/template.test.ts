import { describe, expect, it } from "vitest";
import { fillTemplate } from "./template.ts";

describe("fillTemplate", () => {
  it("puts a value everywhere its name stands, exactly as it is", () => {
    const text = fillTemplate("module/index.ts", {
      id: "core.a",
      entrance: "$& $1 {{id}}", // characters with a meaning for `replace`, and one of our own
      exportName: "coreA",
    });
    expect(text).toContain("// The door of core.a, $& $1 {{id}}.");
    expect(text).toContain("export { coreA }");
  });

  it("stops at a name without a value, because the hole would otherwise be written into the repository", () => {
    expect(() => fillTemplate("module/index.ts", { id: "core.a", entrance: "" })).toThrow(
      'scripts/templates/module/index.ts.txt asks for "exportName"',
    );
  });
});
