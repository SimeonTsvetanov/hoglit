// Whether a screen may offer "Add": only while an engine that is on can open a file.
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RegistryContext } from "../registry/index.ts";
import { useCanImport, useCanOpenTexts } from "./index.ts";
import { createDevice, startOn } from "./test/made-up-app.ts";

// Drawn as text there is no page that could change, so React wants a second way to read the modules. The first one does.
vi.mock(import("react"), async (importOriginal) => ({
  ...(await importOriginal()),
  useSyncExternalStore: (_subscribe, read) => read(),
}));

function AddButton(): string {
  return `${useCanImport() ? "Add" : ""}${useCanOpenTexts() ? " a text" : ""}`;
}

describe("useCanImport", () => {
  it("follows the switches of the engines: one that is on is enough", async () => {
    const { registry } = startOn(createDevice());
    const draw = () =>
      renderToString(createElement(RegistryContext, { value: registry }, createElement(AddButton)));
    expect(draw()).toBe("Add a text");
    await registry.setPersonal("engine.tale", false);
    expect(draw()).toBe("Add");
    await registry.setPersonal("engine.song", false);
    expect(draw()).toBe("");
    await registry.setPersonal("engine.tale", true);
    expect(draw()).toBe("Add a text");
  });
});
