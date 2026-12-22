// The one kind of error a person can repair. A command prints its sentence; every other error is a mistake in our own
// script and keeps its stack trace.

/** A failure we foresaw. Its message says what is wrong and what to do next. */
export class ExpectedFailure extends Error {}

/** Prints a message and lets the command end as failed, after everything it still has to write. */
export function failWith(message: string): void {
  console.error(message);
  process.exitCode = 1;
}

/**
 * Ends a command that stopped with an error: prints the sentence of a foreseen one, throws any other again.
 *
 * @example
 * try {
 *   check();
 * } catch (error) {
 *   endWith(error);
 * }
 */
export function endWith(error: unknown): void {
  if (!(error instanceof ExpectedFailure)) throw error;
  failWith(error.message);
}
