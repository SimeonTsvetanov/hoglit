// Payloads only grow (docs/PLAN.md §5). Two guards: the types below compare each event of today with what it was at its
// release, and released-payloads.json makes sure that nobody changes the event and its saved payload together, unseen.
import type { EventName, EventPayload } from "@app/core/contracts";
import { SAVED_PAYLOADS } from "@app/core/contracts/kit";
import { describe, expect, expectTypeOf, it } from "vitest";
import released from "./released-payloads.json" with { type: "json" };

/** What a listener written at the release counts on. */
type ReleasedPayloads = {
  readonly [Name in EventName]: Readonly<(typeof SAVED_PAYLOADS)[Name][number]>;
};

type PayloadsOfToday = { readonly [Name in EventName]: EventPayload<Name> };

const RECORD = "packages/core/src/contracts/released-payloads.json";

describe("the payload of a released event", () => {
  // That a saved payload still fits its event is held by the `satisfies` of saved-payloads.ts. This is the other direction: a
  // field that became optional, or that may hold more than before, lets every old payload through and breaks its listeners.
  it("still offers all that a listener counts on", () => {
    expectTypeOf<PayloadsOfToday>().toExtend<ReleasedPayloads>();
  });

  it.each(Object.entries(released))("%s is as it was saved", (name, payloads) => {
    const saved: Readonly<Record<string, readonly unknown[]>> = SAVED_PAYLOADS;
    expect(
      saved[name]?.slice(0, payloads.length),
      `A released payload of ${name} is gone or has changed. Put it back in test/saved-payloads.ts, and make the change a new ` +
        "event, or an optional field with a payload of its own behind the old ones. Only an event that no released app has " +
        `ever sent may change: take its line out of ${RECORD}, and write it anew.`,
    ).toEqual(payloads);
  });

  it("is remembered from the first day on", () => {
    expect(
      SAVED_PAYLOADS,
      `Write each new payload of test/saved-payloads.ts into ${RECORD} too. From then on it cannot change any more.`,
    ).toEqual(released);
  });
});
