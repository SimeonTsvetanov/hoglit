// A message between the page and the worker has to arrive, whatever went wrong. `structuredClone` copies as `postMessage` does.
import type { Failure, Result } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { sendable } from "./messages.ts";

const failedBy = (cause: unknown): Result<never> => ({
  ok: false,
  error: { code: "STORAGE_FULL", cause },
});

describe("sendable", () => {
  it("makes an error that cannot be copied into its words, and leaves the code", () => {
    const cause = new Error("The disk is gone.", { cause: () => "a function cannot be sent" });
    expect(() => structuredClone(failedBy(cause))).toThrow("could not be cloned");
    expect(structuredClone(sendable(failedBy(cause)))).toEqual(
      failedBy("Error: The disk is gone."),
    );
  });

  it("leaves words that came in a message as they are", () => {
    expect(sendable(failedBy("Error: The disk is gone."))).toEqual(
      failedBy("Error: The disk is gone."),
    );
  });

  it("has words for something thrown that is no error", () => {
    const thrown = { retry: () => undefined };
    expect(sendable(failedBy(thrown))).toEqual(failedBy("Something that is no error was thrown."));
  });

  it("changes neither a success nor a failure without a cause", () => {
    const error: Failure = { code: "STORAGE_FULL" };
    for (const result of [
      { ok: true, value: 1 },
      { ok: false, error },
    ] as const) {
      expect(sendable(result)).toBe(result);
    }
  });
});
