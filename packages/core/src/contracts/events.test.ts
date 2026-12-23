// Half of this contract exists only for the compiler. `pnpm typecheck` compiles this file: a line under
// `@ts-expect-error` that starts to compile is reported there as an unused directive, and the build fails.
import type { EventName, EventPayload, ListenerOf, ModuleContext } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";
// The door does not offer this one: events are added in events.ts and nowhere else.
import { describeEvent } from "./events.ts";

/**
 * The payloads of the first events, written out a second time: changing one of them has to be done on purpose.
 *
 * A later event need not be added, so that it stays one row in one place. Until it is released its payload may change;
 * after that the samples saved at each release guard it (`docs/PLAN.md` §8).
 */
interface AgreedPayloads {
  "book.added": { readonly bookId: string };
  "book.removed": { readonly bookId: string };
  "book.finished": { readonly bookId: string };
  "position.changed": { readonly editionId: string };
  "session.ended": {
    readonly sessionId: string;
    readonly editionId: string;
    readonly activeSeconds: number;
  };
  "chapter.ended": { readonly editionId: string };
  "note.changed": { readonly noteId: string; readonly change: "added" | "edited" | "deleted" };
  "companion.grew":
    | { readonly kind: "growth"; readonly sessionId: string }
    | { readonly kind: "level"; readonly level: number }
    | { readonly kind: "find" };
  "pro.changed": { readonly change: "bought" | "restored" | "refunded" };
  "job.changed": { readonly jobId: string; readonly change: "progressed" | "finished" | "failed" };
  "room.changed": { readonly itemCode: string; readonly place: string };
  "companion.renamed": { readonly name: string };
  "look.changed": { readonly look: string };
}

/** Stands for what the shell gives a module; the listeners of this file ask it for nothing. */
const context: ModuleContext = {
  send: () => undefined,
  bodyOf: () => {
    throw new Error("no ports here");
  },
  contextOf: () => context,
  openerOf: () => {
    throw new Error("no engines here");
  },
};

/** Stands for the bus: the smallest function that is generic over the event map, as shell.events will be. */
async function send<Name extends EventName>(
  _name: Name,
  payload: EventPayload<Name>,
  listener: ListenerOf<Name>,
): Promise<void> {
  await listener(payload, context);
}

describe("the event map", () => {
  it("carries exactly the agreed payloads, read-only", () => {
    expectTypeOf<{
      [Name in keyof AgreedPayloads]: EventPayload<Name>;
    }>().toEqualTypeOf<AgreedPayloads>();
  });

  it("refuses a row that does not say what the event carries", () => {
    // @ts-expect-error -- the payload type is missing
    describeEvent("A book was lent");
  });

  it("refuses a field that is not one plain value", () => {
    // @ts-expect-error -- a time is a number or an ISO text
    describeEvent<{ lentAt: Date }>("A book was lent"); // eslint-disable-line @typescript-eslint/no-restricted-types -- the compiler has to refuse it too
    // @ts-expect-error -- a function cannot be stored or synced
    describeEvent<{ giveBack: () => void }>("A book was lent");
    // @ts-expect-error -- JSON drops a field that is undefined
    describeEvent<{ to: undefined }>("A book was lent");
    // @ts-expect-error -- a copy of a record; the event carries its id
    describeEvent<{ book: { title: string } }>("A book was lent");
    // @ts-expect-error -- a list is a copy too
    describeEvent<{ bookIds: string[] }>("Books were lent");
  });

  it("accepts a payload that gains an optional field", () => {
    const row = describeEvent<{ bookId: string; to?: string }>("A book was lent");
    expect(row).toEqual({ meaning: "A book was lent" });
  });
});

describe("sending and hearing an event", () => {
  const ignore = (): void => undefined;

  it("gives the listener what was sent", async () => {
    const levels: number[] = [];
    await send("companion.grew", { kind: "level", level: 2 }, (growth) => {
      if (growth.kind === "level") levels.push(growth.level);
    });
    expect(levels).toEqual([2]);
  });

  it("shows the sender that a listener can fail later", async () => {
    // Compared in both directions: with `unknown` here, lint would no longer report a promise nobody waits for.
    expectTypeOf<ReturnType<ListenerOf<"book.added">>>().toEqualTypeOf<void | Promise<void>>();
    const storageIsFull = (): Promise<void> => Promise.reject(new Error("storage is full"));
    await expect(send("book.added", { bookId: "b1" }, storageIsFull)).rejects.toThrow("full");
  });

  it("refuses an event that is not in the map", async () => {
    // @ts-expect-error -- no such event
    await send("no.such", { bookId: "b1" }, ignore);
  });

  it("refuses a payload that belongs to another event, or has a field too many or too few", async () => {
    // @ts-expect-error -- a removed book is named by bookId
    await send("book.removed", { editionId: "e1" }, ignore);
    // @ts-expect-error -- the event carries no such field
    await send("book.removed", { bookId: "b1", noSuchField: 1 }, ignore);
    // @ts-expect-error -- the change is missing
    await send("note.changed", { noteId: "n1" }, ignore);
    // @ts-expect-error -- only a new level has a number
    await send("companion.grew", { kind: "find", level: 2 }, ignore);
  });
});
