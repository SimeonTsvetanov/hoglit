// The version of the app in a form that a reader can read out.
import type { ModuleContext } from "@app/core/contracts";
import { toolsOf } from "./tools.ts";

/**
 * Returns the version that every session gets, without the folder and the ending around it: `/assets/index-B1xq.js` is `B1xq`.
 *
 * @param context - The context of `shell.recorder`.
 */
export function appVersionOf(context: ModuleContext): string {
  const { appVersion } = toolsOf(context);
  return /\/index-([\w-]+)\.js$/.exec(appVersion)?.[1] ?? appVersion;
}
