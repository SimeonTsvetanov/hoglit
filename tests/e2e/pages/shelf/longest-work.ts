// How long the page keeps the browser from drawing.
import type { Page } from "@playwright/test";

/** One event of a trace, as far as it matters here (the "Trace Event Format" of Chromium). */
interface TraceEvent {
  readonly name: string;
  readonly pid: number;
  readonly tid: number;
  /** How long the thread really ran, in millionths of a second. Missing for what took no time. */
  readonly tdur?: number;
  readonly args: { readonly name?: string };
}

/**
 * Returns the longest piece of work on the main thread of the page while something happens, in ms. No frame can be drawn
 * during one. Only Chromium can say it.
 *
 * It is the time of the processor and not that of the clock: a frame measured by the clock is also long when another program
 * has the processor, and here other tests always run.
 */
export async function measureLongestWork(page: Page, work: () => Promise<void>): Promise<number> {
  const browser = page.context().browser();
  if (browser === null) {
    throw new Error("Give a page of the usual browser, not of one with a profile.");
  }
  await browser.startTracing(page, {
    categories: ["disabled-by-default-devtools.timeline", "toplevel"],
  });
  await work();
  const trace = (await browser.stopTracing()).toString();
  // because `stopTracing` promises a text and Chromium its form
  const { traceEvents } = JSON.parse(trace) as { readonly traceEvents: readonly TraceEvent[] };
  const threadOf = ({ pid, tid }: TraceEvent): string => `${String(pid)} ${String(tid)}`;
  const mainThreads = new Set(
    traceEvents
      .filter(({ name, args }) => name === "thread_name" && args.name === "CrRendererMain")
      .map(threadOf),
  );
  const times = traceEvents
    .filter((event) => event.name.endsWith("RunTask") && mainThreads.has(threadOf(event)))
    .map(({ tdur = 0 }) => tdur / 1000);
  if (times.length === 0) {
    throw new Error(
      "The trace names no task of the page: look up in Chromium how it calls them now.",
    );
  }
  return times.reduce((longest, time) => Math.max(longest, time), 0);
}
