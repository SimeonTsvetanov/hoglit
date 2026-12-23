// How the bus delivers. What a module may send and who is on are the registry's business, so its tests hold those.
import type { HeardEvents, ListenerOf, ModuleContext, ModuleId } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { createEventBus } from "./index.ts";

/** Tells contexts apart in these tests; none of them is used. */
function contextOf(id: ModuleId): ModuleContext {
  const refuse = () => {
    throw new Error(`${id} uses its context, which these tests do not expect`);
  };
  return { send: refuse, bodyOf: refuse, contextOf: refuse, openerOf: refuse };
}

/** Starts a bus for the given modules: id → what it hears. */
function busFor(heardBy: Readonly<Record<ModuleId, HeardEvents>>) {
  // because Object.entries widens every key to a text
  const ids = Object.keys(heardBy) as ModuleId[];
  const modules = ids.map((id) => ({ id, hears: heardBy[id] ?? {} }));
  return createEventBus({ running: () => modules, contextOf });
}

/** Hears "book.finished" with a listener that is there at once. */
function hearsWith(listener: ListenerOf<"book.finished">): HeardEvents {
  return { "book.finished": () => Promise.resolve(listener) };
}

/** Resolves when nothing is left to do except what a test holds back itself. No listener here uses a timer. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe("sending", () => {
  it("returns before anyone hears the event, or even loads a listener for it", async () => {
    const listener = vi.fn();
    const load = vi.fn(() => Promise.resolve(listener));
    busFor({ "shell.recorder": { "book.finished": load } })("book.finished", { bookId: "b1" });
    expect(load).not.toHaveBeenCalled();
    await settle();
    expect(listener).toHaveBeenCalledOnce();
  });

  it("fixes who hears an event: a module that turns up later does not, one that has gone still does", async () => {
    const [early, late] = [vi.fn(), vi.fn()];
    let running = [{ id: "feature.stats", hears: hearsWith(early) }] as const;
    const send = createEventBus({ running: () => running, contextOf });
    send("book.finished", { bookId: "b1" });
    running = [{ id: "feature.stats", hears: hearsWith(late) }];
    await settle();
    expect(early).toHaveBeenCalledOnce();
    expect(late).not.toHaveBeenCalled();
  });
});

describe("a listener", () => {
  it("gets the payload and the context of its own module", async () => {
    const own = contextOf("feature.stats");
    const findContext = vi.fn(() => own);
    const listener = vi.fn();
    const modules = [{ id: "feature.stats", hears: hearsWith(listener) }] as const;
    const send = createEventBus({ running: () => modules, contextOf: findContext });
    send("book.finished", { bookId: "b1" });
    await settle();
    expect(findContext).toHaveBeenCalledExactlyOnceWith("feature.stats");
    expect(listener).toHaveBeenCalledExactlyOnceWith({ bookId: "b1" }, own);
  });

  it("is loaded at the first event it hears, and not for an event it does not hear", async () => {
    const load = vi.fn(() => Promise.resolve(() => undefined));
    const send = busFor({ "feature.stats": { "book.finished": load } });
    send("book.added", { bookId: "b1" });
    await settle();
    expect(load).not.toHaveBeenCalled();
    send("book.finished", { bookId: "b1" });
    await settle();
    expect(load).toHaveBeenCalledOnce();
  });

  it("misses nothing while it loads: the events wait for it, in order", async () => {
    const file = Promise.withResolvers<ListenerOf<"book.finished">>();
    const heard: string[] = [];
    const send = busFor({ "feature.stats": { "book.finished": () => file.promise } });
    send("book.finished", { bookId: "b1" });
    send("book.finished", { bookId: "b2" });
    await settle();
    file.resolve(({ bookId }) => {
      heard.push(bookId);
    });
    await settle();
    expect(heard).toEqual(["b1", "b2"]);
  });
});

describe("the order", () => {
  it("is: platform, engine and shell modules first, features after all of those have finished", async () => {
    const recording = Promise.withResolvers<undefined>();
    const heard: string[] = [];
    const hears = (who: string) =>
      hearsWith(() => {
        heard.push(who);
      });
    const send = busFor({
      "feature.stats": hears("feature"),
      "platform.system": hears("platform"),
      "engine.jobs": hears("engine"),
      "shell.recorder": hearsWith(async () => {
        await recording.promise;
        heard.push("shell");
      }),
    });
    send("book.finished", { bookId: "b1" });
    await settle();
    expect(heard).toEqual(["platform", "engine"]);
    recording.resolve(undefined);
    await settle();
    expect(heard).toEqual(["platform", "engine", "shell", "feature"]);
  });

  it("is, for one module, the order in which the events were sent, one at a time and whatever their names", async () => {
    const steps: string[] = [];
    const slow =
      (name: string) =>
      async ({ bookId }: { readonly bookId: string }) => {
        steps.push(`${name} ${bookId} begins`);
        await Promise.resolve();
        steps.push(`${name} ${bookId} ends`);
      };
    const send = busFor({
      "feature.library": {
        "book.added": () => Promise.resolve(slow("added")),
        "book.finished": () => Promise.resolve(slow("finished")),
      },
    });
    send("book.finished", { bookId: "b1" });
    send("book.added", { bookId: "b2" });
    await settle();
    expect(steps).toEqual([
      "finished b1 begins",
      "finished b1 ends",
      "added b2 begins",
      "added b2 ends",
    ]);
  });

  it("is kept by every module for itself: a slow feature delays no other module", async () => {
    const never = new Promise<void>(() => undefined);
    const heard: string[] = [];
    const listener = ({ bookId }: { readonly bookId: string }) => {
      heard.push(bookId);
    };
    const send = busFor({
      "feature.stats": hearsWith(() => never),
      "feature.library": hearsWith(listener),
      "shell.recorder": hearsWith(listener),
    });
    send("book.finished", { bookId: "b1" });
    send("book.finished", { bookId: "b2" });
    await settle();
    expect(heard.toSorted()).toEqual(["b1", "b1", "b2", "b2"]);
  });

  it("is kept in the shell too: a slow shell module delays the features, but no other shell module", async () => {
    const never = new Promise<void>(() => undefined);
    const [recorder, feature] = [vi.fn(), vi.fn()];
    const send = busFor({
      "shell.import": hearsWith(() => never),
      "shell.recorder": hearsWith(recorder),
      "feature.stats": hearsWith(feature),
    });
    send("book.finished", { bookId: "b1" });
    send("book.finished", { bookId: "b2" });
    await settle();
    expect(recorder).toHaveBeenCalledTimes(2);
    expect(feature).not.toHaveBeenCalled();
  });
});

describe("a listener that fails", () => {
  const cause = new Error("the disk is gone");
  it.each<[string, HeardEvents]>([
    ["does not load", { "book.finished": () => Promise.reject(cause) }],
    [
      "throws",
      hearsWith(() => {
        throw cause;
      }),
    ],
    ["rejects", hearsWith(() => Promise.reject(cause))],
  ])(
    "because it %s is reported with module, event and cause, and stops nobody",
    async (_, hears) => {
      const report = vi.spyOn(console, "error").mockReturnValue(undefined);
      const [recorder, feature] = [vi.fn(), vi.fn()];
      const send = busFor({
        "shell.import": hears,
        "shell.recorder": hearsWith(recorder),
        "feature.stats": hearsWith(feature),
      });
      expect(() => {
        send("book.finished", { bookId: "b1" });
      }).not.toThrow();
      await settle();
      expect(report).toHaveBeenCalledExactlyOnceWith(
        'shell.import could not hear "book.finished": its listener did not load, or it failed. The cause follows; ' +
          'repair the listener that the manifest of shell.import names under "hears".',
        cause,
      );
      expect(recorder).toHaveBeenCalledOnce();
      expect(feature).toHaveBeenCalledOnce();
    },
  );

  it("hears the next event, and one that did not load is loaded again", async () => {
    vi.spyOn(console, "error").mockReturnValue(undefined);
    const listener = vi.fn();
    const load = vi
      .fn(() => Promise.resolve<ListenerOf<"book.finished">>(listener))
      .mockRejectedValueOnce(cause);
    const send = busFor({ "feature.stats": { "book.finished": load } });
    send("book.finished", { bookId: "b1" });
    send("book.finished", { bookId: "b2" });
    await settle();
    expect(listener).toHaveBeenCalledExactlyOnceWith({ bookId: "b2" }, expect.anything());
  });
});
