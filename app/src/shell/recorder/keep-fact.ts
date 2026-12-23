// How an event becomes a fact.
import type { ListenerOf } from "@app/core/contracts";
import { FACT, factOf, type RecordedEvent } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { toolsOf } from "./tools.ts";

/** Returns the listener that keeps each event of this name, with the reader's day and time zone at that moment. */
export function keepFact<Name extends RecordedEvent>(what: Name): ListenerOf<Name> {
  return async (payload, context) => {
    const { now, makeId, tellReader } = toolsOf(context);
    const fact = factOf(what, payload, now());
    const added = await context.bodyOf(storagePort).add(FACT, makeId(), fact);
    if (!added.ok) tellReader(added.error);
  };
}
