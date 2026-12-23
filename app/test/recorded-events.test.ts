// Every recorded event is heard by the module that writes the facts, and that module hears nothing that is not recorded. The
// events stand in core.sessions and the listeners in the module plan, so that neither can be changed alone.
import { fileURLToPath } from "node:url";
import { RECORDED_EVENTS } from "@app/core/sessions";
import { describe, expect, it } from "vitest";
import { type PlannedListener, readListener } from "../../scripts/generate/planned-listener.ts";
import { readModulePlan } from "../../scripts/scaffold/module-plan.ts";
import { openRepository } from "../../scripts/scaffold/repository.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

const plan = await readModulePlan(ROOT, openRepository(ROOT));
const recorder = plan.find(({ id }) => id === "shell.recorder");
const listeners = (recorder?.hears ?? [])
  // because the generator has checked every name in the plan
  .map((planned) => readListener(planned as PlannedListener))
  // The one event whose fact is a record of its own: the session.
  .filter(({ event }) => event !== "session.ended");

describe("the module plan of shell.recorder", () => {
  it("hears every recorded event", () => {
    expect(
      listeners.map(({ event }) => event),
      "Write each event of RECORDED_EVENTS into the line of shell.recorder in docs/architecture/modules.mjs.",
    ).toEqual(expect.arrayContaining([...RECORDED_EVENTS]));
  });

  it("hears no event that is never recorded, but those that a later wave begins to send", () => {
    const due = listeners.filter(({ fromWave }) => fromWave === undefined);
    expect(
      [...RECORDED_EVENTS],
      "Write each event that shell.recorder hears into RECORDED_EVENTS of core.sessions, or no fact is made of it.",
    ).toEqual(expect.arrayContaining(due.map(({ event }) => event)));
  });
});
