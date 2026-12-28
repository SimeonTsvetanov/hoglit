import { valueOf } from "@app/core/contracts/kit";
import type { StoragePort } from "@app/platform/storage";
import { expect, it } from "vitest";
import { type Dictionaries, dictionariesOf } from "./dictionaries.ts";
import { dictionaryOf, startApp } from "./test/made-up-app.ts";

const SEA = dictionaryOf("Sea", [{ word: "sea", text: "salt water" }]);
const LAND = dictionaryOf("Land", [
  { word: "sea", text: "where the land ends" },
  { word: "hill", text: "a small mountain" },
]);

/** What each dictionary says, as "Sea: salt water". */
async function ask(list: Dictionaries, word: string): Promise<readonly string[]> {
  const answers = valueOf(await list.lookUp(word, "en"));
  return answers.map(({ dictionary, meanings }) => {
    const text = meanings.flatMap(({ lines }) => lines.flat()).map((part) => part.text);
    return `${dictionary.name}: ${text.join("")}`;
  });
}

const idOf = (list: Dictionaries, name: string): string =>
  list.current().dictionaries.find((one) => one.name === name)?.id ?? "";

it("explains a word out of every dictionary that has it", async () => {
  const list = dictionariesOf(startApp().context);
  await list.add([...SEA, ...LAND]);
  expect(list.current()).toMatchObject({ state: "read", adding: undefined, failure: undefined });
  const [one, other] = list.current().dictionaries;
  expect([one?.wordCount, other?.wordCount].toSorted()).toEqual([1, 2]);
  expect((await ask(list, "Seas")).toSorted()).toEqual([
    "Land: where the land ends",
    "Sea: salt water",
  ]);
  expect(await ask(list, "hills")).toEqual(["Land: a small mountain"]);
  expect(await ask(list, "cloud")).toEqual([]);
});

it("keeps the same dictionary once", async () => {
  const { context, fileCount } = startApp();
  const list = dictionariesOf(context);
  await list.add(SEA);
  await list.add(SEA);
  expect(list.current().dictionaries).toHaveLength(1);
  expect(fileCount()).toBe(1);
});

it("does not ask one that was put away, brings it back, and removes its file at the end", async () => {
  const { context, fileCount } = startApp();
  const list = dictionariesOf(context);
  await list.add([...SEA, ...LAND]);
  const id = idOf(list, "Sea");
  list.remove(id);
  expect(await ask(list, "sea")).toEqual(["Land: where the land ends"]);
  list.undo(id);
  expect(await ask(list, "sea")).toHaveLength(2);

  list.remove(id);
  await list.endRemovals();
  expect(list.current().dictionaries.map(({ name }) => name)).toEqual(["Land"]);
  expect(fileCount()).toBe(1);
  await list.reload();
  expect(list.current().dictionaries).toHaveLength(1);
});

it('removes for good only the one whose "Undo" has passed, and the other one can still come back', async () => {
  const { context, fileCount } = startApp();
  const list = dictionariesOf(context);
  await list.add([...SEA, ...LAND]);
  const [sea, land] = [idOf(list, "Sea"), idOf(list, "Land")];
  list.remove(sea);
  list.remove(land);
  await list.endRemovals(sea);
  expect(list.current().dictionaries.map(({ name }) => name)).toEqual(["Land"]);
  expect([...list.current().removed]).toEqual([land]);
  expect(fileCount()).toBe(1);
  list.undo(land);
  expect(await ask(list, "hills")).toEqual(["Land: a small mountain"]);
});

it("stays away when the list is opened again while its file still goes", async () => {
  const list = dictionariesOf(startApp().context);
  await list.add(SEA);
  list.remove(idOf(list, "Sea"));
  await Promise.all([list.endRemovals(), list.reload()]);
  expect(list.current().dictionaries).toEqual([]);
});

it("is there again, with the reason, when it could not be removed", async () => {
  const remove: StoragePort["remove"] = () =>
    Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } });
  const list = dictionariesOf(startApp({ remove }).context);
  await list.add(SEA);
  list.remove(idOf(list, "Sea"));
  await list.endRemovals();
  expect(list.current()).toMatchObject({
    dictionaries: [{ name: "Sea" }],
    failure: { code: "STORAGE_BLOCKED" },
  });
});

it("comes back when the same one is added right after it was put away", async () => {
  const { context, fileCount } = startApp();
  const list = dictionariesOf(context);
  await list.add(SEA);
  list.remove(idOf(list, "Sea"));
  await list.add(SEA);
  expect(list.current().removed.size).toBe(0);
  expect(await ask(list, "sea")).toEqual(["Sea: salt water"]);
  expect(fileCount()).toBe(1);
});

it("says that a file is no dictionary, and keeps nothing", async () => {
  const { context, fileCount } = startApp();
  const list = dictionariesOf(context);
  const [letter] = dictionaryOf("letter", []);
  if (letter === undefined) throw new Error("There is no file.");
  await list.add([{ ...letter, name: "letter.txt" }]);
  expect(list.current()).toMatchObject({
    adding: undefined,
    failure: { code: "DICTIONARY_NOT_TAKEN" },
  });
  expect(fileCount()).toBe(0);
});

it("keeps no file whose record cannot be written", async () => {
  const change: StoragePort["change"] = () =>
    Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } });
  const { context, fileCount } = startApp({ change });
  const list = dictionariesOf(context);
  await list.add(SEA);
  expect(list.current().failure?.code).toBe("STORAGE_FULL");
  expect(fileCount()).toBe(0);
});

it("does not claim that there are none when the storage gives nothing", async () => {
  const refuses: StoragePort["list"] = () =>
    Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } });
  const list = dictionariesOf(startApp({ list: refuses }).context);
  await list.reload();
  expect(list.current()).toMatchObject({
    state: "unreadable",
    failure: { code: "STORAGE_BLOCKED" },
  });
});
