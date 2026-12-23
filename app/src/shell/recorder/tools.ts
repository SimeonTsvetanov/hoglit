// What the rest of this module works with: the clock, new ids, the version of the app and a way to tell the reader. The
// start of the app gives them, so that a test can set the clock.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { Moment } from "@app/core/sessions";

/** What the recorder works with. */
export interface RecorderTools {
  /** Looks at the clock. */
  readonly now: () => Moment;
  /** Makes a new random id. */
  readonly makeId: () => string;
  /** Written into each session. */
  readonly appVersion: string;
  /** Tells the reader what went wrong while no screen was waiting for an answer. */
  readonly tellReader: (failure: Failure) => void;
}

/** By the context of this module, of which every started app has one: two apps in one test then share nothing. */
const toolsByContext = new WeakMap<ModuleContext, RecorderTools>();

/** Keeps the tools for everything that gets this context later. */
export function giveTools(context: ModuleContext, tools: RecorderTools): void {
  toolsByContext.set(context, tools);
}

/**
 * Returns the tools of the started app.
 *
 * @throws An error when the recorder was not started, or when it gets the context of another module.
 */
export function toolsOf(context: ModuleContext): RecorderTools {
  const tools = toolsByContext.get(context);
  if (tools === undefined) {
    throw new Error(
      'The recorder has no clock for this context. Give it its own, context.contextOf("shell.recorder"), and call ' +
        "startRecorder before anything else, as show-app.tsx does.",
    );
  }
  return tools;
}
