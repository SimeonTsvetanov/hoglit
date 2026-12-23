// The four switches: the one place that decides whether a module is on.
import {
  defineRecord,
  type ModuleId,
  type RecordKind,
  type SwitchedOff,
  type SwitchName,
} from "@app/core/contracts";
import { tierOf } from "@app/core/entitlements";
import * as z from "zod/mini";
import type { AppModule } from "./app-module.ts";

/** Where the switches stand. The build switch is missing here, because it is the module list itself. */
export interface SwitchStates {
  /** The release switch: modules that ship but sleep. */
  readonly dormant: ReadonlySet<ModuleId>;
  readonly hasPro: boolean;
  /** Turned off by the reader. A saved id may come from another version of the app, so it can be any text. */
  readonly personalOff: ReadonlySet<string>;
}

/**
 * Finds the first switch that is off, in the order build, release, Pro, personal.
 *
 * @remarks
 * A module that is `undefined` is not in this build. Release and personal act only on a module whose manifest names them,
 * and Pro on every module with a `"pro"` row in `core.entitlements`; a `mixed` module is never off for want of Pro. The
 * answer is `undefined` when the module is on.
 */
export function switchedOffBy(
  module: AppModule | undefined,
  states: SwitchStates,
): SwitchName | undefined {
  if (module === undefined) return "build";
  if (hasSwitch(module, "release") && states.dormant.has(module.id)) return "release";
  if (tierOf(module.id) === "pro" && !states.hasPro) return "pro";
  if (hasSwitch(module, "personal") && states.personalOff.has(module.id)) return "personal";
  return undefined;
}

/** Tells whether the module's manifest names the switch. Pro cannot be asked for: it is a row in `core.entitlements`. */
export function hasSwitch({ switchedOff }: AppModule, name: SwitchedOff["by"][number]): boolean {
  return switchedOff !== "never" && switchedOff.by.includes(name);
}

/** The reader's own switches: one record per module the reader has touched; its id is the module's id. */
export const PERSONAL_SWITCH: RecordKind<{ readonly isOn: boolean }> = defineRecord({
  name: "personalSwitch",
  version: 1,
  fields: { isOn: z.boolean() },
});
