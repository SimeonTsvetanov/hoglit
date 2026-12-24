// What the port cannot say at all is checked by the compiler: `pnpm typecheck` compiles this file, and a line under
// `@ts-expect-error` that starts to compile fails the build.
import { defineFact, defineRecord } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";
import * as z from "zod/mini";
import { type EraserPort, eraserPort } from "./eraser-port.ts";
import { createMemoryStorage } from "./memory.ts";
import { type StoragePort, storagePort } from "./port.ts";
import type { StorageStep } from "./step.ts";

const finish = defineFact({ name: "finish", version: 1, fields: { bookId: z.string() } });
const place = defineRecord({ name: "place", version: 1, fields: { chapter: z.number() } });
const steps: readonly StorageStep[] = [
  { number: 1, creates: { finish: "all", place: "latest" }, changes: {} },
];

describe("the port that deletes facts", () => {
  it("is another one than the storage port, so whoever asks for that one cannot delete a fact", () => {
    expect(eraserPort).not.toBe(storagePort);
    expectTypeOf<keyof EraserPort>().toEqualTypeOf<"erase">();
    expectTypeOf<StoragePort>().not.toExtend<EraserPort>();
  });

  it("writes no fact in the place of those that go", async () => {
    const stays = { kind: finish, id: "f", fields: { bookId: "b" } };
    // @ts-expect-error -- what stays is a kind of record
    const erased = createMemoryStorage({ steps }).erase(() => ({ gone: [], stays }));
    await expect(erased).rejects.toThrow("a fact is never changed");
  });
});

describe("the storage port", () => {
  it("has the id of its module", () => {
    expect(storagePort.id).toBe("platform.storage");
  });

  it("has seven calls, so a new way to write is a decision and not an accident", () => {
    expectTypeOf<keyof StoragePort>().toEqualTypeOf<
      "read" | "list" | "change" | "remove" | "add" | "turnInto" | "claim"
    >();
  });

  it("does not let a fact be changed or removed", async () => {
    const storage = createMemoryStorage({ steps });
    // @ts-expect-error -- `change` takes a kind of record
    const changed = storage.change(finish, "f", () => ({ bookId: "b" }));
    await expect(changed).rejects.toThrow("Add a newer fact that corrects it");
    // @ts-expect-error -- `remove` takes a kind of record
    await expect(storage.remove(finish, "f")).rejects.toThrow("never changed or removed");
    // @ts-expect-error -- `turnInto` takes a kind of record first
    const turned = storage.turnInto(finish, "f", { factKind: finish, facts: [] });
    await expect(turned).rejects.toThrow("never changed or removed");
    // @ts-expect-error -- `claim` takes a kind of record: a fact has no state that a window could work on
    await expect(storage.claim(finish, "f")).rejects.toThrow("never changed or removed");
  });

  it("does not take a record for a fact, or fields of another kind", async () => {
    const storage = createMemoryStorage({ steps });
    // @ts-expect-error -- `add` takes a kind of fact
    await expect(storage.add(place, "a", { chapter: 1 })).rejects.toThrow("with `change`");
    // @ts-expect-error -- `turnInto` adds facts, so it takes a kind of fact for them
    const turned = storage.turnInto(place, "a", { factKind: place, facts: [] });
    await expect(turned).rejects.toThrow("with `change`");
    // @ts-expect-error -- a chapter is a number
    const wrongField = storage.change(place, "a", () => ({ chapter: "one" }));
    await expect(wrongField).rejects.toThrow('not a valid "place"');
    // @ts-expect-error -- `chapter` is missing, and `chapters` is not a field
    const misspelt = storage.change(place, "a", () => ({ chapters: 1 }));
    await expect(misspelt).rejects.toThrow('no field "chapters"');
  });
});
