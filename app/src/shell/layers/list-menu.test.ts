// The rules of the menu: what a manifest alone brings into it.
import { MENU_PLACES } from "@app/core/contracts";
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
  expect(opensOf([notes, madeUpExtra, room])).toEqual(["main.room", "main.notes"]);
  expect(opensOf([madeUpExtra, notes])).toEqual(["main.notes"]);
  expect(opensOf([madeUpExtra])).toEqual([]);
});

it("a feature with two screens has a row for each, wherever their places are", () => {
  const two: AppModule = {
    ...madeUpExtra,
    slots: { "main.notes": load, "main.room": load },
    menu: [
      { place: "notes", label: "notes", opens: "main.notes" },
      { place: "room", label: "room", opens: "main.room" },
    ],
  };
  expect(opensOf([two])).toEqual(["main.room", "main.notes"]);
});

it("a row without a screen behind it is left out", () => {
  const lost: AppModule = {
    ...madeUpExtra,
    menu: { place: "room", label: "a", opens: "main.lost" },
  };
  expect(opensOf([lost])).toEqual([]);
});

it("has the order of CF-4, with the profile, Settings, Help and About at the end", () => {
  const reading = [
    "reading",
    "room",
    "growth",
    "rewards",
    "shelf",
    "free",
    "notes",
    "voices",
    "convert",
  ];
  expect(MENU_PLACES).toEqual([...reading, "profile", "settings", "help", "about"]);
});
