// A result is only a type, so nothing of it can run wrong: the compiler keeps what it promises. `pnpm typecheck` compiles
// this file, and a line under `@ts-expect-error` that starts to compile fails the build.
import type { Failure, Result } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";

/** Stands for any work that can fail for a reason the reader may meet. */
function countPages(pages: readonly string[]): Result<number> {
  if (pages.length === 0) return { ok: false, error: { code: "RECORD_DAMAGED" } };
  return { ok: true, value: pages.length };
}

describe("a result", () => {
  it("gives the value only after the caller has asked whether the work succeeded", () => {
    const counted = countPages(["one", "two"]);
    // @ts-expect-error -- it may have failed, and then there is no value
    expect(counted.value).toBe(2);
    if (counted.ok) expectTypeOf(counted.value).toEqualTypeOf<number>();
    else expectTypeOf(counted.error).toEqualTypeOf<Failure>();
  });

  it("cannot hold a value and a failure at once, or a failure with an unknown code", () => {
    const error: Failure = { code: "STORAGE_FULL" };
    // @ts-expect-error -- it succeeded, so there is no failure
    const both: Result<number> = { ok: true, value: 1, error };
    // @ts-expect-error -- every code is declared in ERROR_CODES
    const unknown: Failure = { code: "NO_IDEA" };
    expect([both, unknown]).toHaveLength(2);
  });
});
