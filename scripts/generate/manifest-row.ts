// Turns a manifest into a row of the module list, so that a built module can stand beside a planned one, and be compared
// with its line (module-list.ts).
import type { EventName, ModuleManifest } from "@app/core/contracts";
import { tierOf } from "@app/core/entitlements";
import { NEVER_OFF, type ModuleRow } from "./module-row.ts";

/** Returns the row of a built module: its manifest, and its tier from `core.entitlements`. */
export function rowOf(manifest: ModuleManifest): ModuleRow {
  const { id, what, wave, needs } = manifest;
  const dot = id.indexOf(".");
  return {
    id,
    layer: id.slice(0, dot) as ModuleRow["layer"], // because an id begins with its layer
    name: id.slice(dot + 1),
    what,
    wave,
    needs,
    emits: "emits" in manifest ? manifest.emits : [],
    // because Object.keys forgets which keys the object has
    hears: "hears" in manifest ? (Object.keys(manifest.hears) as EventName[]) : [],
    tier: tierOf(id),
    off: describeOff(manifest),
    slot: listPlaces(manifest),
  };
}

function describeOff(manifest: ModuleManifest): string {
  if (!("switchedOff" in manifest) || manifest.switchedOff === "never") return NEVER_OFF;
  return manifest.switchedOff.readerNotices;
}

function listPlaces(manifest: ModuleManifest): string {
  if (!("slots" in manifest)) return "";
  return [
    ...Object.keys(manifest.slots),
    ...(manifest.settings === undefined ? [] : ["settings"]),
    ...(manifest.menu === undefined ? [] : ["menu"]),
  ].join(", ");
}
