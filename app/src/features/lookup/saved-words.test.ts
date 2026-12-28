import { madeUpWord } from "@app/core/lookup/kit";
import { valueOf } from "@app/core/contracts/kit";
import type { StoragePort } from "@app/platform/storage";
import { expect, it } from "vitest";
import { savedWordsOf } from "./saved-words.ts";
import { startApp } from "./test/made-up-app.ts";

const { word, sentence, bookId, editionId, place } = madeUpWord();
const BURROW = { word, sentence, bookId, editionId, place };

it("keeps a word once for each book, with the sentence in which it was looked up last", async () => {
  const { context } = startApp();
  const words = savedWordsOf(context);
  const first = valueOf(await words.remember(BURROW));
  const second = valueOf(
    await words.remember({ ...BURROW, word: "Burrows", headword: "burrow", sentence: "Two." }),
  );
  expect(second).toBe(first);
  valueOf(await words.remember({ ...BURROW, bookId: "alice" }));
  await words.reload();
  expect(
    words
      .current()
      .words.map((one) => [one.bookId, one.sentence])
      .toSorted(),
  ).toEqual([
    ["alice", "The burrow was deep."],
    ["walden", "Two."],
  ]);
});

it("brings a removed word back, until nobody can ask for it any more", async () => {
  const words = savedWordsOf(startApp().context);
  const id = valueOf(await words.remember(BURROW));
  expect(await words.remove(id)).toBeUndefined();
  expect(words.current().words).toEqual([]);
  await words.undo(id);
  expect(words.current()).toMatchObject({ words: [{ id, word: "burrow" }], removed: new Map() });

  await words.remove(id);
  words.forgetRemoved();
  await words.undo(id);
  await words.reload();
  expect(words.current().words).toEqual([]);
});

it('forgets one removed word when its "Undo" has passed, and keeps the other one ready', async () => {
  const words = savedWordsOf(startApp().context);
  const burrow = valueOf(await words.remember(BURROW));
  const shore = valueOf(await words.remember({ ...BURROW, word: "shore" }));
  await words.remove(burrow);
  await words.remove(shore);
  words.forgetRemoved(burrow);
  expect([...words.current().removed.keys()]).toEqual([shore]);
  await words.undo(burrow);
  await words.undo(shore);
  expect(words.current().words).toMatchObject([{ word: "shore" }]);
});

it("says when a word could not be kept or removed, and shows nothing that is not so", async () => {
  const refused = { ok: false, error: { code: "STORAGE_FULL" } } as const;
  const full: StoragePort["change"] = () => Promise.resolve(refused);
  const words = savedWordsOf(startApp({ change: full }).context);
  expect(await words.remember(BURROW)).toEqual(refused);
  expect(words.current().words).toEqual([]);

  const stuck: StoragePort["remove"] = () => Promise.resolve(refused);
  const others = savedWordsOf(startApp({ remove: stuck }).context);
  const id = valueOf(await others.remember(BURROW));
  expect(await others.remove(id)).toEqual(refused.error);
  expect(others.current().words).toHaveLength(1);
});
