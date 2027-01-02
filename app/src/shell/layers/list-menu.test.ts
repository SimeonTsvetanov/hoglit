// The rules of the menu: what a manifest alone brings into it.
import { MENU_GROUPS } from "@app/core/contracts";
import { expect, it } from "vitest";
import type { AppModule } from "../registry/index.ts";
import { listMenu } from "./list-menu.ts";
import { madeUpExtra } from "./test/made-up-features.tsx";

const load = () => Promise.resolve();
const featureOf = (id: "feature.notes" | "feature.stats", place: "notes" | "room"): AppModule => ({
  ...madeUpExtra,
  id,
  slots: { [`main.${place}`]: load },
  menu: { place, label: "menu.title", opens: `main.${place}` },
});
const opensOf = (modules: readonly AppModule[]) => listMenu(modules).map(({ opens }) => opens);

it("a feature brings its row with its manifest alone, in the order that was decided, and takes it along", () => {
  const [notes, room] = [featureOf("feature.notes", "notes"), featureOf("feature.stats", "room")];
  expect(opensOf([room, madeUpExtra, notes])).toEqual(["main.notes", "main.room"]);
  expect(opensOf([madeUpExtra, notes])).toEqual(["main.notes"]);
  expect(opensOf([madeUpExtra])).toEqual([]);
});

it("a feature with two screens has a row for each, wherever their places are", () => {
  const two: AppModule = {
    ...madeUpExtra,
    slots: { "main.notes": load, "main.room": load },
    menu: [
      { place: "room", label: "room", opens: "main.room" },
      { place: "notes", label: "notes", opens: "main.notes" },
    ],
  };
  expect(opensOf([two])).toEqual(["main.notes", "main.room"]);
});

it("a row without a screen behind it is left out", () => {
  const lost: AppModule = {
    ...madeUpExtra,
    menu: { place: "room", label: "a", opens: "main.lost" },
  };
  expect(opensOf([lost])).toEqual([]);
});

it("has the order of CF-4: the books, what one sets, the hedgehog, and what explains the app", () => {
  expect(MENU_GROUPS).toEqual([
    ["shelf", "free", "reading", "notes"],
    ["settings", "profile"],
    ["room", "growth", "rewards", "voices", "convert"],
    ["help", "about"],
  ]);
});
