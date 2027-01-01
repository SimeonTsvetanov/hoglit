// Holds for every storage step of the app: it has a saved copy, and that copy still opens with the steps of today.
// Here the kinds are bare; app/test/stored-kinds.test.ts opens the same copies with the real kinds of all modules.
import { defineFact, defineRecord } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { createMemoryBench } from "../test/memory-bench.ts";
import type { UnreadRecord } from "../port.ts";
import type { SavedCopy, StorageStep } from "../step.ts";
import copy001 from "./001-personal-switch.json";
import copy002 from "./002-language.json";
import copy003 from "./003-first-run.json";
import copy004 from "./004-books.json";
import copy005 from "./005-facts.json";
import copy006 from "./006-sessions.json";
import copy007 from "./007-places.json";
import { personalSwitchStep } from "./001-personal-switch.ts";
import copy008 from "./008-import.json";
import copy009 from "./009-earlier-growth.json";
import copy010 from "./010-unshown-book.json";
import copy011 from "./011-hint.json";
import copy012 from "./012-reading-settings.json";
import copy013 from "./013-companion-name.json";
import copy014 from "./014-look.json";
import copy015 from "./015-swapped-pages.json";
import copy016 from "./016-recordings.json";
import copy017 from "./017-first-run-step.json";
import copy020 from "./020-own-fonts-and-colours.json";
import copy021 from "./021-daily-goal.json";
import copy022 from "./022-rewards.json";
import copy023 from "./023-room-things.json";
import copy024 from "./024-opened-finds.json";
import copy025 from "./025-outfit.json";
import copy026 from "./026-notes.json";
import copy027 from "./027-reading-voice.json";
import copy028 from "./028-dictionaries-and-words.json";
import copy029 from "./029-profile-books.json";
import copy030 from "./030-signed-in.json";
import copy031 from "./031-ship.json";
import copy032 from "./032-recording-sound.json";
import copy033 from "./033-add-year-goal.json";
import copy034 from "./034-add-own-shelves.json";
import copy035 from "./035-add-reminder.json";
import { STORAGE_STEPS } from "./list.ts";

/** What the app held after each step, in the order of the steps. A new step adds its copy here. */
const SAVED_COPIES: readonly SavedCopy[] = [
  copy001,
  copy002,
  copy003,
  copy004,
  copy005,
  copy006,
  copy007,
  copy008,
  copy009,
  copy010,
  copy011,
  copy012,
  copy013,
  copy014,
  copy015,
  copy016,
  copy017,
  copy020,
  copy021,
  copy022,
  copy023,
  copy024,
  copy025,
  copy026,
  copy027,
  copy028,
  copy029,
  copy030,
  copy031,
  copy032,
  copy033,
  copy034,
  copy035,
];

/** The kinds that a step creates or changes. */
const touchedBy = ({ creates, changes }: StorageStep): readonly string[] => [
  ...new Set([...Object.keys(creates), ...Object.keys(changes)]),
];

/** Opens a saved copy as the app of today does, and returns what could not be read. Checks only id and version. */
async function unreadToday(copy: SavedCopy): Promise<readonly UnreadRecord[]> {
  const bench = createMemoryBench();
  await bench.restore(copy);
  const storage = bench.open(STORAGE_STEPS);
  const lists = Object.keys(copy).map((name) => {
    const isFact = STORAGE_STEPS.some(({ creates }) => creates[name] === "all");
    const version = STORAGE_STEPS.findLast((step) => touchedBy(step).includes(name))?.number ?? 0;
    const description = { name, version, fields: {} };
    return storage.list(isFact ? defineFact(description) : defineRecord(description));
  });
  return (await Promise.all(lists)).flatMap((list) => valueOf(list).unread);
}

describe("the storage steps of the app", () => {
  // A gap is no harm: a record passes through every step after its own version. It comes when several are built at once.
  it("stand in the order of their numbers, and no two have the same", () => {
    const numbers = STORAGE_STEPS.map(({ number }) => number);
    expect(numbers).toEqual([...new Set(numbers)].toSorted((one, other) => one - other));
  });

  it("create every kind once, and change only a kind that an earlier step created", () => {
    const created = new Set<string>();
    for (const { creates, changes } of STORAGE_STEPS) {
      expect([...created]).toEqual(expect.arrayContaining(Object.keys(changes)));
      for (const name of Object.keys(creates)) {
        expect(created).not.toContain(name);
        created.add(name);
      }
    }
  });

  it("have a saved copy each, with a record of every kind the step touches, written by that step", () => {
    expect(SAVED_COPIES).toHaveLength(STORAGE_STEPS.length);
    for (const [i, step] of STORAGE_STEPS.entries()) {
      for (const name of touchedBy(step)) {
        const versions = SAVED_COPIES[i]?.[name]?.map(({ version }) => version);
        expect(versions, `step ${String(step.number)}, ${name}`).toContain(step.number);
      }
    }
  });

  it.each(SAVED_COPIES.map((copy, i) => [STORAGE_STEPS[i]?.number, copy] as const))(
    "still open the saved copy of step %i",
    async (_number, copy) => {
      expect(await unreadToday(copy)).toEqual([]);
    },
  );
});

describe("the saved copy of step 1", () => {
  // The step is invented and stands on step 1 alone, so this stays true when the app gets a step 2 of its own.
  it("opens after an invented step 2", async () => {
    const addReason: StorageStep = {
      number: 2,
      creates: {},
      changes: { personalSwitch: ({ isOn }) => ({ reason: isOn === true ? "new" : "unused" }) },
    };
    const switchOfTomorrow = defineRecord({
      name: "personalSwitch",
      version: 2,
      fields: { isOn: z.boolean(), reason: z.string() },
    });
    const bench = createMemoryBench();
    await bench.restore(copy001);
    const storage = bench.open([personalSwitchStep, addReason]);
    expect(await storage.read(switchOfTomorrow, "feature.stats")).toEqual({
      ok: true,
      value: { id: "feature.stats", version: 2, isOn: false, reason: "unused" },
    });
  });
});
