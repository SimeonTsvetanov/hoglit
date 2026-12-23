// The reader's own switches moving. `switchedOffBy` stands in here with a body that knows only the personal switch, so
// that these tests are about the moving and not about the decision, which switches.test.ts holds.
import type { Result } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { featureModule, shellModule, startWith } from "./test/example-modules.ts";
import type { RegistryOptions, SwitchStates } from "./index.ts";

vi.mock(import("./switches.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  switchedOffBy: (module, { personalOff }: SwitchStates) =>
    module !== undefined && personalOff.has(module.id) ? "personal" : undefined,
}));

const reminder = featureModule("feature.reminder", {
  switchedOff: { by: ["personal"], readerNotices: "No reminder" },
});
const look = shellModule("shell.look");
const modules = [look, reminder];
const SAVED = { ok: true, value: undefined } as const;

describe("setPersonal", () => {
  it("acts at once, tells the subscribers, and then saves", async () => {
    const steps: string[] = [];
    const saved: Result<void> = { ok: false, error: { code: "STORAGE_FULL" } };
    const savePersonal = vi.fn(() => {
      steps.push("saves");
      return Promise.resolve(saved);
    });
    const registry = startWith({ modules, savePersonal });
    registry.subscribe(() => {
      // Both answers are new by now. React reads `running` in this very call and draws nothing when it is the old array.
      const running = registry.running().map(({ id }) => id);
      steps.push(`tells: ${String(registry.offBy(reminder.id))}, runs: ${running.join()}`);
    });

    const answer = registry.setPersonal(reminder.id, false);

    expect(steps).toEqual(["tells: personal, runs: shell.look"]);
    expect(registry.running()).toEqual([look]);
    // What the storage answers reaches whoever moved the switch, who tells the reader.
    expect(await answer).toBe(saved);
    expect(steps).toEqual(["tells: personal, runs: shell.look", "saves"]);
    expect(savePersonal).toHaveBeenCalledExactlyOnceWith(reminder.id, false);
  });

  it("turns a module on again, also one that was off at the start, and leaves the caller's set alone", async () => {
    const personalOff = new Set([reminder.id]);
    const registry = startWith({ modules, personalOff });
    expect(registry.offBy(reminder.id)).toBe("personal");
    await registry.setPersonal(reminder.id, true);
    expect(registry.running()).toEqual(modules);
    expect(personalOff).toEqual(new Set([reminder.id]));
  });

  it.each([
    ["on", true, []],
    ["off", false, [reminder.id]],
  ])("saves again but tells nobody when the switch is %s already", async (_, isOn, personalOff) => {
    const savePersonal = vi.fn(() => Promise.resolve(SAVED));
    const registry = startWith({ modules, savePersonal, personalOff: new Set(personalOff) });
    const onChange = vi.fn();
    registry.subscribe(onChange);
    const before = registry.running();
    await registry.setPersonal(reminder.id, isOn);
    expect(savePersonal).toHaveBeenCalledExactlyOnceWith(reminder.id, isOn);
    expect(onChange).not.toHaveBeenCalled();
    expect(registry.running()).toBe(before);
  });

  it.each(["shell.look", "feature.stats", "feature.gone"] as const)(
    "rejects for %s, which has no personal switch, and saves nothing",
    async (id) => {
      const switchedOff = { by: ["release"], readerNotices: "No numbers" } as const;
      const all = [...modules, featureModule("feature.stats", { switchedOff })];
      const savePersonal = vi.fn();
      const registry = startWith({ modules: all, savePersonal });
      await expect(registry.setPersonal(id, false)).rejects.toThrow(
        `${id} has no personal switch in this build. ` +
          'Show a switch only for a module whose "switchedOff.by" names "personal".',
      );
      expect(savePersonal).not.toHaveBeenCalled();
      expect(registry.running()).toEqual(all);
    },
  );
});

describe("what is stored in the end", () => {
  it("is the last of two quick moves, also when the first save is the slow one", async () => {
    const slowSave = Promise.withResolvers<undefined>();
    const stored: boolean[] = [];
    const savePersonal = async (_: string, isOn: boolean) => {
      if (stored.length === 0 && !isOn) await slowSave.promise;
      stored.push(isOn);
      return SAVED;
    };
    const registry = startWith({ modules, savePersonal });
    const first = registry.setPersonal(reminder.id, false);
    // The first save has begun, and waits, before the reader moves the switch back.
    await Promise.resolve();
    const second = registry.setPersonal(reminder.id, true);
    slowSave.resolve(undefined);
    await Promise.all([first, second]);
    expect(stored).toEqual([false, true]);
  });

  it("is where the switch stands, also when a subscriber moved it back", async () => {
    const savePersonal = vi.fn<RegistryOptions["savePersonal"]>(() => Promise.resolve(SAVED));
    const registry = startWith({ modules, savePersonal });
    registry.subscribe(() => void registry.setPersonal(reminder.id, true));
    await registry.setPersonal(reminder.id, false);
    expect(registry.offBy(reminder.id)).toBeUndefined();
    expect(savePersonal).toHaveBeenLastCalledWith(reminder.id, true);
  });

  it("is the next move when a save rejects; the rejection reaches whoever moved the switch", async () => {
    const bug = new Error("no such kind");
    const savePersonal = vi.fn(() => Promise.resolve(SAVED)).mockRejectedValueOnce(bug);
    const registry = startWith({ modules, savePersonal });
    await expect(registry.setPersonal(reminder.id, false)).rejects.toBe(bug);
    expect(await registry.setPersonal(reminder.id, true)).toBe(SAVED);
    expect(savePersonal).toHaveBeenLastCalledWith(reminder.id, true);
  });
});

describe("a module the reader turns off", () => {
  it("hears no event sent after that, and hears again when it is turned on", async () => {
    const [moved, always] = [vi.fn(), vi.fn()];
    const hears = (listener: () => void) => ({ "book.added": () => Promise.resolve(listener) });
    const registry = startWith({
      modules: [
        shellModule("shell.import", { emits: ["book.added"] }),
        { ...reminder, hears: hears(moved) },
        featureModule("feature.stats", { hears: hears(always) }),
      ],
    });
    const { send } = registry.contextOf("shell.import");
    await registry.setPersonal(reminder.id, false);
    send("book.added", { bookId: "b1" });
    await vi.waitFor(() => {
      expect(always).toHaveBeenCalledOnce();
    });
    expect(moved).not.toHaveBeenCalled();
    await registry.setPersonal(reminder.id, true);
    send("book.added", { bookId: "b2" });
    await vi.waitFor(() => {
      expect(moved).toHaveBeenCalledExactlyOnceWith({ bookId: "b2" }, expect.anything());
    });
  });
});

describe("running", () => {
  it("is the same array until a switch moves, and then a new one", async () => {
    const registry = startWith({ modules });
    const before = registry.running();
    expect(registry.running()).toBe(before);
    await registry.setPersonal(reminder.id, false);
    expect(registry.running()).not.toBe(before);
    expect(before).toEqual(modules);
  });
});

describe("subscribe", () => {
  it("calls back until it is ended, also when the same function was given twice", async () => {
    const registry = startWith({ modules });
    const onChange = vi.fn();
    const endFirst = registry.subscribe(onChange);
    const endSecond = registry.subscribe(onChange);
    endFirst();
    await registry.setPersonal(reminder.id, false);
    expect(onChange).toHaveBeenCalledOnce();
    endSecond();
    await registry.setPersonal(reminder.id, true);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("does not call a function that another one ended during the same move", async () => {
    const registry = startWith({ modules });
    const ended = vi.fn();
    registry.subscribe(() => {
      end();
    });
    const end = registry.subscribe(ended);
    await registry.setPersonal(reminder.id, false);
    expect(ended).not.toHaveBeenCalled();
  });

  it("calls a function that was added during a move from the next move on", async () => {
    const registry = startWith({ modules });
    const added = vi.fn();
    const end = registry.subscribe(() => {
      end();
      registry.subscribe(added);
    });
    await registry.setPersonal(reminder.id, false);
    expect(added).not.toHaveBeenCalled();
    await registry.setPersonal(reminder.id, true);
    expect(added).toHaveBeenCalledOnce();
  });

  it("reports a function that throws; the others are called and the choice is saved", async () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    const savePersonal = vi.fn(() => Promise.resolve(SAVED));
    const registry = startWith({ modules, savePersonal });
    const cause = new Error("no screen");
    const onChange = vi.fn();
    registry.subscribe(() => {
      throw cause;
    });
    registry.subscribe(onChange);
    await registry.setPersonal(reminder.id, false);
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("subscribe"), cause);
    expect(onChange).toHaveBeenCalledOnce();
    expect(savePersonal).toHaveBeenCalledOnce();
  });
});
