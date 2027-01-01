// How a book gets its look, and what a stored setting may be.
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import {
  changeSettings,
  READING_SETTINGS,
  type ReadingSettings,
  settleSettings,
} from "@app/core/library";
import { describe, expect, it } from "vitest";

const CHOSEN = {
  font: "lora",
  size: 24,
  lineSpacing: 1.8,
  usesPublisherStyle: false,
  margins: 40,
  pageColour: "sepia",
  columns: 1,
  usesHyphens: false,
  warmLight: 40,
  turnsWithVolume: false,
} as const satisfies ReadingSettings;

describe("settleSettings", () => {
  it("lets a new book begin with what was chosen last", () => {
    expect(settleSettings(CHOSEN)).toEqual(CHOSEN);
    expect(settleSettings()).toEqual({});
  });

  it("leaves a book its own, and gives every book the colour and the margins of the reader", () => {
    expect(settleSettings(CHOSEN, { size: 16, margins: 8 })).toEqual({
      size: 16,
      margins: 40,
      pageColour: "sepia",
      columns: 1,
      usesHyphens: false,
      warmLight: 40,
      turnsWithVolume: false,
    });
  });
});

it("changeSettings keeps what the choice does not name, and nothing that belongs to the storage", () => {
  const stored = { id: "app", version: 12, size: 24, margins: 40 };
  expect(changeSettings(stored, { size: 28 })).toEqual({ size: 28, margins: 40 });
  expect(changeSettings({ ...stored, columns: 1 }, { columns: undefined })).toEqual({
    size: 24,
    margins: 40,
  });
});

describe("the stored settings", () => {
  const stored = { id: "app", version: 12, ...CHOSEN };

  it("may miss every field", () => {
    expect(READING_SETTINGS.check(stored)).toMatchObject({ ok: true });
    expect(READING_SETTINGS.check({ id: "app", version: 12 })).toMatchObject({ ok: true });
  });

  it.each(
    listWrongValues({
      font: ["", 1],
      size: [0, -1, "18", Number.NaN],
      lineSpacing: [0, "1.5"],
      usesPublisherStyle: ["no", 0],
      margins: [0, "wide"],
      pageColour: ["", 3],
      columns: [0, 3, "1"],
      fit: ["", "height", 1],
      flow: ["", "scroll", 1],
      usesHyphens: ["no", 0],
      warmLight: [-1, 101, 0.5, "40"],
      turnsWithVolume: ["yes", 1],
    } satisfies Record<keyof ReadingSettings, readonly unknown[]>),
  )("refuse a %s that is %j", (path, value) => {
    assertRefused(READING_SETTINGS, putInto(stored, path, value), path);
  });
});
