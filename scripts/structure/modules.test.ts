import { describe, expect, it } from "vitest";
import { readModule } from "./modules.ts";

const PATH = "app/src/features/notes/module.ts";

describe("readModule", () => {
  it("reads the id, the needs and the events of a manifest, wherever they stand", () => {
    const text = `
      // needs: ["shell.look"]
      export const notes = defineModule({
        what: "needs: nothing", id: "feature.notes",
        needs: ["engine.marks", \`platform.storage\`],
        hears: { "book.added": () => load(), ...others }, emits: ["note.changed", LATER],
      });`;

    expect(readModule(PATH, text)).toEqual({
      folder: "app/src/features/notes",
      id: "feature.notes",
      needs: ["engine.marks", "platform.storage"],
      events: ["book.added", "note.changed"],
    });
  });

  it.each([
    { name: "nothing", text: "" },
    { name: "another function", text: 'describe({ id: "feature.notes", needs: [] });' },
    { name: "no object", text: "defineModule(notes);" },
    { name: "no id", text: "defineModule({ needs: [] });" },
    { name: "a calculated id", text: 'defineModule({ id: "feature." + name, needs: [] });' },
    { name: "no needs", text: 'defineModule({ id: "feature.notes" });' },
    { name: "needs from elsewhere", text: 'defineModule({ id: "feature.notes", needs: NEEDS });' },
    {
      name: "needs that borrow",
      text: 'defineModule({ id: "feature.notes", needs: [...NEEDS] });',
    },
    { name: "a short form", text: 'defineModule({ id: "feature.notes", needs });' },
  ])("refuses a manifest that shows $name", ({ text }) => {
    expect(() => readModule(PATH, text)).toThrow(
      `${PATH} does not show who the module is and what it needs. Write defineModule(`,
    );
  });
});
