// The one error of the licence check that a person can repair. main.ts prints its sentence; every other error is
// a mistake in the check itself and keeps its stack trace.

/** A failure we foresaw. Its message says what is wrong and what to do next. */
export class ExpectedFailure extends Error {}
