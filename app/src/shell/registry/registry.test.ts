// What the registry gives to modules: who is loaded, who hears whom, and what a context allows.
import { type BoundBody, definePort, type ModuleContext, type Port } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { featureModule, platformModule, shellModule, startWith } from "./test/example-modules.ts";

interface Shelf {
  readonly keep: (bookId: string) => void;
}
const shelfPort: Port<Shelf> = definePort("platform.storage");
const storage = platformModule("platform.storage");

/** Hears "book.added": `load` shows whether the listener was loaded, `listener` what it heard. */
function hearsAdded() {
  const listener = vi.fn();
  const load = vi.fn(() => Promise.resolve(listener));
  return { listener, load, hears: { "book.added": load } };
}

describe("two modules", () => {
  it("talk only through an event: neither names the other", async () => {
    const { listener, hears } = hearsAdded();
    const importer = shellModule("shell.import", { emits: ["book.added"] });
    const library = featureModule("feature.library", { hears });
    const registry = startWith({ modules: [importer, library] });
    registry.contextOf("shell.import").send("book.added", { bookId: "b1" });
    await vi.waitFor(() => {
      expect(listener).toHaveBeenCalledOnce();
    });
    expect(listener).toHaveBeenCalledWith({ bookId: "b1" }, registry.contextOf("feature.library"));
    expect([...importer.needs, ...library.needs]).toEqual([]);
  });
});

describe("a module", () => {
  const importer = shellModule("shell.import", { emits: ["book.added"] });
  const recorder = hearsAdded();

  /** Sends "book.added" and waits until a module that is always there has heard it, so all earlier ones have too. */
  async function sendAdded(send: ModuleContext["send"]): Promise<void> {
    recorder.listener.mockClear();
    send("book.added", { bookId: "b1" });
    await vi.waitFor(() => {
      expect(recorder.listener).toHaveBeenCalledOnce();
    });
  }

  it("that is missing from the list is not loaded, and the registry says that the build left it out", async () => {
    const missing = hearsAdded();
    const library = featureModule("feature.library", { hears: missing.hears });
    const last = featureModule("feature.stats", { hears: recorder.hears });
    const registry = startWith({ modules: [importer, last] });
    await sendAdded(registry.contextOf("shell.import").send);
    expect(missing.load).not.toHaveBeenCalled();
    expect(registry.modules).toEqual([importer, last]);
    expect(registry.running()).toEqual([importer, last]);
    expect(registry.offBy(library.id)).toBe("build");
    expect(() => registry.contextOf(library.id)).toThrow(
      "feature.library has no context, because it is not in this build. " +
        'Add its manifest to MODULES, or ask "offBy" first.',
    );
  });

  it("that sleeps stays in the list, but is not running and hears nothing", async () => {
    const asleep = hearsAdded();
    const reminder = featureModule("feature.reminder", {
      hears: asleep.hears,
      switchedOff: { by: ["release"], readerNotices: "No reminder" },
    });
    const last = featureModule("feature.stats", { hears: recorder.hears });
    const registry = startWith({
      modules: [importer, reminder, last],
      dormant: new Set([reminder.id]),
    });
    await sendAdded(registry.contextOf("shell.import").send);
    expect(asleep.load).not.toHaveBeenCalled();
    expect(registry.modules).toEqual([importer, reminder, last]);
    expect(registry.running()).toEqual([importer, last]);
    expect(registry.offBy(reminder.id)).toBe("release");
    expect(registry.offBy(last.id)).toBeUndefined();
  });

  it("costs nothing at the start: no listener, slot or settings section is loaded", () => {
    const { load, hears } = hearsAdded();
    const part = vi.fn(() => Promise.resolve("part"));
    const slots = { "home.top": part };
    const settings = { place: "numbers", load: part } as const;
    startWith({ modules: [featureModule("feature.stats", { hears, slots, settings })] });
    expect(load).not.toHaveBeenCalled();
    expect(part).not.toHaveBeenCalled();
  });
});

describe("the context of a module", () => {
  const keep = vi.fn();
  const body: Shelf = { keep };
  const importer = shellModule("shell.import", {
    needs: ["platform.storage"],
    emits: ["book.added"],
  });

  /** A function of `shell.import`, as a feature finds it at that module's door. */
  function importBook({ bodyOf, send }: ModuleContext, bookId: string): void {
    bodyOf(shelfPort).keep(bookId);
    send("book.added", { bookId });
  }

  function start() {
    const { listener, hears } = hearsAdded();
    const library = featureModule("feature.library", { needs: ["shell.import"], hears });
    const modules = [storage, importer, library];
    const registry = startWith({ modules, bodies: [shelfPort.bind(body)] });
    return { registry, library: registry.contextOf("feature.library"), listener };
  }

  it("lets a feature call a shell function that stores and sends, with the context of that module", async () => {
    const { library, listener } = start();
    importBook(library.contextOf("shell.import"), "b1");
    expect(keep).toHaveBeenCalledExactlyOnceWith("b1");
    await vi.waitFor(() => {
      expect(listener).toHaveBeenCalledExactlyOnceWith({ bookId: "b1" }, library);
    });
  });

  it("is the same object each time, also when another module asks for it", () => {
    const { registry, library } = start();
    expect(registry.contextOf("feature.library")).toBe(library);
    expect(library.contextOf("shell.import")).toBe(registry.contextOf("shell.import"));
  });

  it("gives each port its own body", () => {
    const filesPort: Port<string> = definePort("platform.files");
    const files = platformModule("platform.files");
    const look = shellModule("shell.look", { needs: ["platform.files"] });
    const bodies = [shelfPort.bind(body), filesPort.bind("the files")];
    const registry = startWith({ modules: [storage, files, look], bodies });
    expect(registry.contextOf("shell.look").bodyOf(filesPort)).toBe("the files");
  });

  it("tells two ports of one module apart, and says when one of them has no body", () => {
    const platesPort: Port<string> = definePort("platform.storage");
    const look = shellModule("shell.look", { needs: ["platform.storage"] });
    const startWithBodies = (bodies: readonly BoundBody[]) =>
      startWith({ modules: [storage, look], bodies }).contextOf("shell.look");
    const both = startWithBodies([shelfPort.bind(body), platesPort.bind("the plates")]);
    expect(both.bodyOf(shelfPort)).toBe(body);
    expect(both.bodyOf(platesPort)).toBe("the plates");
    expect(() => startWithBodies([shelfPort.bind(body)]).bodyOf(platesPort)).toThrow(
      "shell.look asks for a port of platform.storage that has no body. " +
        'Hand a body to startRegistry, made with the "bind" of that port.',
    );
  });

  it("refuses an event that is not in the manifest's emits, and nobody hears it", async () => {
    const { library, listener } = start();
    expect(() => {
      library.send("book.added", { bookId: "b1" });
    }).toThrow(
      'feature.library may not send "book.added", because its manifest does not name it. Add it to "emits", ' +
        'or call the module that sends it and hand over its context, found with "contextOf".',
    );
    // Delivery is in the background, so a forbidden event would arrive only now.
    await new Promise((resolve) => setTimeout(resolve));
    expect(listener).not.toHaveBeenCalled();
  });

  it("refuses it to a shell module in the same way", () => {
    const { send } = startWith({ modules: [shellModule("shell.look")] }).contextOf("shell.look");
    expect(() => {
      send("book.added", { bookId: "b1" });
    }).toThrow('shell.look may not send "book.added"');
  });

  it("refuses a port and a module that are not in the manifest's needs", () => {
    const { library } = start();
    const message =
      'feature.library may not use platform.storage, because its manifest does not name it. Add it to "needs"; ' +
      "where the compiler refuses that, as between two features, send an event that platform.storage hears.";
    expect(() => library.bodyOf(shelfPort)).toThrow(message);
    expect(() => library.contextOf("platform.storage")).toThrow(message);
  });

  it("refuses them to a shell module in the same way", () => {
    const look = startWith({ modules: [shellModule("shell.look")] }).contextOf("shell.look");
    expect(() => look.bodyOf(shelfPort)).toThrow("shell.look may not use platform.storage");
    expect(() => look.contextOf("shell.import")).toThrow("shell.look may not use shell.import");
  });

  it("does not exist for a core rule, also when the manifest names it", () => {
    const library = featureModule("feature.library", { needs: ["core.library"] });
    const context = startWith({ modules: [library] }).contextOf(library.id);
    expect(() => context.contextOf("core.library")).toThrow(
      "core.library has no context, because core rules are pure functions and need none. " +
        "Import them from the door of core.library and call them directly.",
    );
  });
});
