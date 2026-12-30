// When a file is asked for once more, and when not.
import type { Result } from "@app/core/contracts";
import { expect, it, vi } from "vitest";
import { bringAgain } from "./bring-again.ts";
import type { FileQuestion } from "./port.ts";

const FILE: FileQuestion = { address: "https://archive.org/download/a/b.mp3", maxSize: 9 };
const LOST = { ok: false, error: { code: "SERVER_NOT_REACHED" } } as const;
const THERE = { ok: true, value: new Blob(["a book"]) } as const;

/** Lets each try end like this, and says how many there were. */
async function bringWith(
  answers: readonly Result<Blob | undefined>[],
  { question = FILE, begins = false, isOffline = false } = {},
) {
  const pauses: number[] = [];
  const bring = vi.fn((asked: FileQuestion) => {
    if (begins) asked.onProgress?.(3, 6);
    return Promise.resolve(answers[bring.mock.calls.length - 1] ?? LOST);
  });
  const brought = await bringAgain(question, bring, {
    isOffline: () => isOffline,
    wait: (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
  });
  return { brought, tries: bring.mock.calls.length, pauses };
}

it("asks again while the server does not answer, and takes the file when it comes", async () => {
  expect(await bringWith([LOST, LOST, THERE])).toEqual({
    brought: THERE,
    tries: 3,
    pauses: [1_000, 4_000],
  });
});

it("gives up after three tries", async () => {
  expect(await bringWith([])).toMatchObject({ brought: LOST, tries: 3 });
});

it("does not begin anew when a part was there", async () => {
  expect(await bringWith([], { begins: true })).toMatchObject({ brought: LOST, tries: 1 });
});

it("asks once without a connection, and once when the server has said no", async () => {
  expect(await bringWith([], { isOffline: true })).toMatchObject({ tries: 1 });
  const refused = { ok: false, error: { code: "SERVER_BUSY" } } as const;
  expect(await bringWith([refused])).toMatchObject({ brought: refused, tries: 1 });
});

it("asks no more once the reader has stopped it", async () => {
  const question = { ...FILE, signal: AbortSignal.abort() };
  expect(await bringWith([], { question })).toMatchObject({
    brought: { ok: true, value: undefined },
    tries: 1,
  });
});
