// How a check of the kit says that a promise is broken: it throws. A test runner's own `expect` is not used, because the
// kit also runs where there is none, such as inside a browser page or on a phone.
import type { ErrorCode, Result } from "@app/core/contracts";

/** Writes a value as text that is the same for equal values, whatever the order of their fields. */
function asText(value: unknown): string {
  const text = JSON.stringify(value, (_field, part: unknown) =>
    typeof part === "object" && part !== null && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).toSorted(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  ) as string | undefined; // because JSON has no text for `undefined`, although the declared type says otherwise
  return text ?? "nothing";
}

/**
 * Compares two values as JSON, whatever the order of their fields. What JSON cannot tell apart counts as equal: a field
 * that is `undefined` and one that is missing, `NaN` and `null`.
 *
 * @param what - What the value is, as the beginning of the error message.
 */
export function assertEqual(actual: unknown, expected: unknown, what: string): void {
  if (asText(actual) === asText(expected)) return;
  throw new Error(`${what} should be ${asText(expected)}, but is ${asText(actual)}.`);
}

/** Returns the value of a result that has to be a success. */
export function valueOf<Value>(result: Result<Value>): Value {
  if (result.ok) return result.value;
  throw new Error(`Expected a value, but got the failure ${result.error.code}.`, {
    cause: result.error.cause,
  });
}

/** Makes sure that a result is a failure with this code. */
export function assertFails(result: Result<unknown>, code: ErrorCode): void {
  assertEqual(result.ok ? "a success" : result.error.code, code, "The outcome");
}

/** Makes sure that a call rejects, as it has to for a bug of the caller. Returns what it rejected with. */
export async function assertRejects(call: Promise<unknown>, bug: string): Promise<unknown> {
  // The last `throw` stands outside `try`, because inside it would be caught and count as the expected rejection.
  let outcome: unknown;
  try {
    outcome = await call;
  } catch (error: unknown) {
    return error;
  }
  throw new Error(`${bug} should reject, but gave ${asText(outcome)}.`);
}
