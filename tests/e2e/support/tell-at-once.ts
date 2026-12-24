// Writes down what went wrong in a browser test as soon as it is over. The list of Playwright tells it only at the very end,
// so a run that is stopped by its time limit would say which tests are red, and not why.
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";

/** Enough for the message, what was expected, and the line of the spec. */
const MOST_LINES = 30;

/** Used on CI only (playwright.config.ts): on a computer of one's own nobody stops the run. */
export default class TellAtOnce implements Reporter {
  onTestEnd(test: TestCase, { errors }: TestResult): void {
    // An exception has to fail, and then nothing is wrong (exceptions.ts).
    if (test.ok()) return;
    const title = test.titlePath().filter(Boolean).join(" › ");
    const text = errors.map(({ message, value, snippet }) =>
      [message ?? value, snippet].filter(Boolean).join("\n"),
    );
    const lines = text.join("\n").split("\n").slice(0, MOST_LINES);
    console.error([`RED ${title}`, ...lines].join("\n    "));
  }

  /** The list beside it writes the usual lines. */
  printsToStdio(): boolean {
    return false;
  }
}
