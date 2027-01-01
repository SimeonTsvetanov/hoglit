# EXTENDING — how to add one more of a kind

Everything we expect the app to gain has a **socket**: a small interface, a place where new pieces go, and usually a kit
of tests that each piece has to pass (`PLAN.md` §4). This document has one recipe for every socket that a module fills.
To see the finished form of one, follow its link to a real example.

**The recipes are run.** `pnpm test:recipes` follows them in a copy of the repository, from top to bottom, and CI does it
on every push. It reads this file, so these lines are for you and for the test alike:

- A block of `sh` holds commands, one on each line, run at the root of the repository.
- A block of `diff` changes the file after `+++`. Lines with `+` are new, lines with `-` go, and the others are there
  already and show the place. A block with only `+` is a new file. With a `*` it means every file that fits.
- A block or a line in any other form is an error, so nothing here is only for show.
- `<number>` stands for the number that the command before it gave the new storage step.
- **Proof** has to pass. **Forgotten** is tried too: for each line of its block that step is left out, and the command has
  to fail with these words. A sentence above the block is about steps that no check here notices.
- **By hand** names work that no block can do. Such a recipe is taken back after its proof.

They tell one story, about a made-up feature that offers the reader a cup of tea. Each recipe may use what those before it
have added. Every real addition ends with `pnpm verify`; the proof of a recipe is the part of it that knows this kind.
While you work on one, `pnpm test:recipes A look` follows those before it and proves only this one; without a name the
command proves all and ends with `pnpm verify`.

## The recipes

### A module

**When.** Something new has a name of its own and could be taken out again: a screen with its rules, a door to the device,
a calculation. A module is a decision first, so it begins with its line in the module plan. The example is a feature; the
other five layers go the same way. A real one to read: [onboarding](../app/src/features/onboarding/module.ts).

**Step 1.** Its line in the module plan: what it does, what it will need, what the reader notices without it. The head of
the file explains the fields.

```diff
+++ docs/architecture/modules.mjs
   // ── Features ──────────────────────────────────────────────────────────────
+  m('feature.tea', 'Offers the reader a cup of tea', ['platform.storage', 'shell.layers', 'shell.look', 'shell.words'],
+    { tier: 'free', slot: 'home', off: 'Nobody offers tea' }),
```

**Step 2.** Its word in the glossary.

```diff
+++ docs/GLOSSARY.md
 | Word | Modules | Meaning |
 |---|---|---|
+| tea | `feature.tea` | offers the reader a cup of tea |
```

**Step 3.** The draft: folder, door, manifest, card, word files, a first test and the line in `MODULES`.

```sh
pnpm new:module feature.tea
```

**You write** what every `TODO(feature.tea)` asks for, and the card.

**Proof.**

```sh
pnpm test app/src/features/tea
pnpm structure
pnpm generate --check
```

**Forgotten.**

```text
Without step 1, pnpm new:module feature.tea says: feature.tea is not in
Without step 2, pnpm docs:check says: feature.tea
```

### A place on a screen

**When.** A feature shows something. Most often it is a whole screen; its name begins with the layer it asks for
(`main.`, `sheet.`, `full.`, `companion.`, `alert.`), and the shell decides on which page that is. `full.` is only for a
screen that shows a book: it is opened with `{ bookId }`, and no address alone opens it. A real one to read:
[library](../app/src/features/library/module.ts).

**Step 1.** The component, with `Screen` around it, or `Alert` when the name begins with `alert.`. Every text comes from the
word files.

```diff
+++ app/src/features/tea/ui/tea-screen.tsx
+// The screen with the tea.
+import type { ReactNode } from "react";
+import { Screen } from "../../../shell/layers/index.ts";
+import { useWords } from "../../../shell/words/index.ts";
+import { teaWords } from "../words.ts";
+
+/** Offers a cup of tea. */
+export function TeaScreen(): ReactNode {
+  const say = useWords(teaWords);
+  return (
+    <Screen title={say("screen.title")}>
+      <p>{say("screen.offer")}</p>
+    </Screen>
+  );
+}
```

**Step 2.** Its texts, in every language.

```diff
+++ app/src/features/tea/words/en.json
-{ "public.sentence": "TODO: Offers the reader a cup of tea" }
+{
+  "public.sentence": "A cup of tea goes well with a book.",
+  "screen.title": "Tea",
+  "screen.offer": "Would you like a cup?"
+}
```

```diff
+++ app/src/features/tea/words/bg.json
-{ "public.sentence": "TODO: Offers the reader a cup of tea" }
+{
+  "public.sentence": "Чаша чай върви добре с книга.",
+  "screen.title": "Чай",
+  "screen.offer": "Искате ли чаша чай?"
+}
```

**Step 3.** One line under `slots`, and the modules that the feature now uses under `needs`.

```diff
+++ app/src/features/tea/module.ts
-  // TODO(feature.tea): the module plan names platform.storage, shell.look, shell.words. Add each together with the code
-  // that uses it.
-  needs: ["core.contracts", "shell.layers"],
+  needs: ["shell.layers", "shell.words"],
```

```diff
+++ app/src/features/tea/module.ts
-  // TODO(feature.tea): the module plan puts it here: home. Name the slots, and its section in Settings if it has one.
-  slots: {},
+  slots: {
+    "main.tea": () => import("./ui/tea-screen.tsx").then((file) => file.TeaScreen),
+  },
```

**Step 4.** The documents that list what each module needs.

```sh
pnpm generate
```

**You write** the way in: a button anywhere calls `openScreen("main.tea")`, and hides while `useHasScreen("main.tea")`
says no. The name is enough, so no feature imports another.

**Proof.** `pnpm e2e` looks at the screen in every window size; it needs a browser, so it is a CI job of its own.

```sh
pnpm typecheck
pnpm test scripts/words
pnpm build
```

**Forgotten.**

```text
Without step 1, pnpm typecheck says: Cannot find module './ui/tea-screen.tsx'
Without step 2, pnpm typecheck says: "screen.title"
Without step 4, pnpm generate --check says: docs/MODULES.md
```

### A settings section

**When.** The reader can choose something about a feature. The section belongs to that feature and disappears with it.
A real one to read: the language, in [onboarding](../app/src/features/onboarding/module.ts).

**Step 1.** The component: a `Section`, which has the heading and the look of all sections.

```diff
+++ app/src/features/tea/ui/tea-section.tsx
+// The section of this module in Settings.
+import type { ReactNode } from "react";
+import { Section } from "../../../shell/look/index.ts";
+import { useWords } from "../../../shell/words/index.ts";
+import { teaWords } from "../words.ts";
+
+/** Says which tea there is. */
+export function TeaSection(): ReactNode {
+  const say = useWords(teaWords);
+  return (
+    <Section title={say("section.title")}>
+      <p>{say("section.kind")}</p>
+    </Section>
+  );
+}
```

**Step 2.** Its texts.

```diff
+++ app/src/features/tea/words/en.json
   "screen.title": "Tea",
+  "section.title": "Kind of tea",
+  "section.kind": "Linden, with honey.",
```

```diff
+++ app/src/features/tea/words/bg.json
   "screen.title": "Чай",
+  "section.title": "Вид чай",
+  "section.kind": "Липов, с мед.",
```

**Step 3.** One field in the manifest, and the module that brings `Section` under `needs`. The `place` of the section is one of `SETTINGS_PLACES`
([places.ts](../packages/core/src/contracts/places.ts)), which has the order of the sections. A row in the menu is the field
`menu` in the same way.

```diff
+++ app/src/features/tea/module.ts
-  needs: ["shell.layers", "shell.words"],
+  needs: ["shell.layers", "shell.look", "shell.words"],
```

```diff
+++ app/src/features/tea/module.ts
   words: teaWords,
+  settings: {
+    place: "reading",
+    load: () => import("./ui/tea-section.tsx").then((file) => file.TeaSection),
+  },
```

**Step 4.** The documents that list what each module needs.

```sh
pnpm generate
```

**Proof.**

```sh
pnpm typecheck
pnpm test scripts/words
```

**Forgotten.**

```text
Without step 1, pnpm test scripts/words says: section.title
Without step 2, pnpm typecheck says: "section.kind"
Without step 3, pnpm structure says: app/src/features/tea/ui/tea-section.tsx is imported by nothing
Without step 4, pnpm generate --check says: docs/MODULES.md
```

### A kind of record

**When.** A feature has to remember something. Each kind of record begins with a **storage step**, which gives it its
version; a later step can change its meaning. A real one to read:
[first-run.ts](../app/src/shell/layers/first-run.ts). How to change an old kind:
[the card of the storage](../packages/platform/src/storage/README.md).

**Step 1.** The step with its number, its saved copy and its line in both lists.

```sh
pnpm new:piece storage-step add-tea-cup
```

**Step 2.** What begins with it, and what the storage holds afterwards. The saved copy proves for ever that the app of
the day can open this record. The drafted test goes: it is for steps that change an old record.

```diff
+++ packages/platform/src/storage/steps/*-add-tea-cup.ts
-/** TODO(storage-step add-tea-cup): say what begins with this step, or what changes, and why. */
+/** Begins the kind `teaCup`. */
```

```diff
+++ packages/platform/src/storage/steps/*-add-tea-cup.ts
-  // TODO(storage-step add-tea-cup): name each kind that begins here, like `word: "latest"`. Its version is <number>.
-  creates: {},
-  // TODO(storage-step add-tea-cup): or name each kind that changes, with the function that returns its new fields.
+  creates: { teaCup: "latest" },
   changes: {},
```

```diff
+++ packages/platform/src/storage/steps/*-add-tea-cup.json
-{}
+{ "teaCup": [{ "id": "app", "version": <number>, "isEmpty": true }] }
```

```sh
rm packages/platform/src/storage/steps/*-add-tea-cup.test.ts
```

**Step 3.** The kind itself, in the module that owns it. Its version is the number of the step.

```diff
+++ app/src/features/tea/tea-cup.ts
+// What is kept about the tea.
+import { defineRecord, type RecordKind } from "@app/core/contracts";
+import * as z from "zod/mini";
+
+/** Whether the reader has drunk the tea: one record, under the id `app`. */
+export const TEA_CUP: RecordKind<{ readonly isEmpty: boolean }> = defineRecord({
+  name: "teaCup",
+  version: <number>,
+  fields: { isEmpty: z.boolean() },
+});
```

**Step 4.** The kind in the door of the module and on its card, because the tests and the documents find it there.

```diff
+++ app/src/features/tea/index.ts
 export { featureTea } from "./module.ts";
+export { TEA_CUP } from "./tea-cup.ts";
```

```diff
+++ app/src/features/tea/README.md
 - `featureTea`: the manifest.
+- `TEA_CUP`: the kind of record it owns.
```

```sh
pnpm generate
```

**Step 5.** The kind on the privacy page, in words for the reader. What the page says about it has to be true from the
commit that writes the first record.

```diff
+++ site/pages/privacy/en.ts
   keptRecords: {
+    teaCup: "Whether you have drunk the tea.",
```

```diff
+++ site/pages/privacy/bg.ts
   keptRecords: {
+    teaCup: "Дали чаят е изпит.",
```

```sh
pnpm public:write
```

**Step 6.** What becomes of it when the reader deletes the reading history. A kind that says what was read, or when, goes: then
`what-goes.ts` of `shell.recorder` names it too. The tea says neither, so it stays.

```diff
+++ app/test/deleted-history.test.ts
   session: () => false,
+  teaCup: () => true,
```

**Step 7.** Whether it goes into a backup. Whatever a reader would miss on a new phone does: it gets a line with its rule in
[carried-kinds.ts](../app/src/features/backup/carried-kinds.ts) and in the table of the
[page about all stored data](adr/001-what-a-reader-keeps.md), "What a backup takes along". Such a kind lives in a core or
shell module, because one feature never imports another. The tea can be drunk again, so it stays behind.

```diff
+++ app/test/backup.test.ts
   unshownBook: "what this browser could not show",
+  teaCup: "a cup that stands beside this device",
```

**Step 8.** The lock. From `main` the step reaches readers, and what it did to their records can never be taken back. So its
fingerprint is written down, last of all: afterwards a change of the step or of its saved copy fails.

One exception: when nobody can write the kind before the app opens its first book, put the name of the step into
`waitForFirstBook` in `released-steps.json` instead ([STACK.md](STACK.md), "The lock on storage steps"). The step may then
change until the app can open books.

```sh
pnpm steps:record
```

**Proof.**

```sh
pnpm test packages/platform/src/storage/steps app/test/stored-kinds app/test/deleted-history app/test/backup scripts/released-steps
pnpm generate --check
pnpm public:check
```

**Forgotten.** Step 4 is missed only until other code uses the kind. From then on nothing turns red: `docs/DATA.md` lacks
the kind, and no test compares it with the storage steps.

```text
Without step 2, pnpm test app/test/stored-kinds says: teaCup fits the storage steps
Without step 3, pnpm typecheck says: Cannot find module './tea-cup.ts'
Without step 4, pnpm structure says: app/src/features/tea/tea-cup.ts is imported by nothing
Without step 5, pnpm test app/test/stored-kinds says: Name each kind under keptRecords
Without step 6, pnpm test app/test/deleted-history says: Does the new kind say what was read
Without step 7, pnpm test app/test/backup says: Would a reader miss the new kind on a new phone
Without step 8, pnpm test scripts/released-steps says: is not recorded. When it is finished, run `pnpm steps:record`
```

### An opening step

**When.** A feature has to come before the shelf, such as a welcome or a question that cannot wait. The shell asks each
module in the order of `MODULES`, and the first answer counts. A real one to read:
[choose-opening.ts](../app/src/features/onboarding/choose-opening.ts).

**Step 1.** The function that answers which screen comes first, or `undefined`. It needs what the last recipe added.

```diff
+++ app/src/features/tea/choose-opening.ts
+// Whether the app opens with the tea.
+import { storagePort } from "@app/platform/storage";
+import type { ChooseOpening } from "../../shell/layers/index.ts";
+import { TEA_CUP } from "./tea-cup.ts";
+
+/** Opens the tea until the cup is empty. A storage that cannot be read must not offer tea at every start. */
+export const chooseOpening: ChooseOpening = async ({ bodyOf }) => {
+  const cup = await bodyOf(storagePort).read(TEA_CUP, "app");
+  return cup.ok && cup.value?.isEmpty !== true ? "main.tea" : undefined;
+};
```

**Step 2.** Its test, with a storage in memory.

```diff
+++ app/src/features/tea/choose-opening.test.ts
+// Both answers, each from a storage in memory.
+import type { ModuleContext } from "@app/core/contracts";
+import { createMemoryStorage } from "@app/platform/storage/memory";
+import { describe, expect, it } from "vitest";
+import { chooseOpening } from "./choose-opening.ts";
+import { TEA_CUP } from "./tea-cup.ts";
+
+describe("the opening of the tea", () => {
+  it("offers a cup until it is empty", async () => {
+    const storage = createMemoryStorage();
+    const context = { bodyOf: () => storage } as unknown as ModuleContext; // because only the storage is asked for
+    expect(await chooseOpening(context)).toBe("main.tea");
+    await storage.change(TEA_CUP, "app", () => ({ isEmpty: true }));
+    expect(await chooseOpening(context)).toBeUndefined();
+  });
+});
```

**Step 3.** The slot `app.opening`, and the storage under `needs`.

```diff
+++ app/src/features/tea/module.ts
-  needs: ["shell.layers", "shell.look", "shell.words"],
+  needs: ["platform.storage", "shell.layers", "shell.look", "shell.words"],
```

```diff
+++ app/src/features/tea/module.ts
   slots: {
+    "app.opening": () => import("./choose-opening.ts").then((file) => file.chooseOpening),
```

```sh
pnpm generate
```

**Proof.**

```sh
pnpm test app/src/features/tea
pnpm typecheck
pnpm structure
```

**Forgotten.**

```text
Without step 2, pnpm test app/src/features/tea/choose-opening says: No test files found
Without step 3, pnpm structure says: app/src/features/tea/module.ts
```

### An event

**When.** Something happened that other modules may want to know, and the sender does not care who listens. A real one to
read: any row of [events.ts](../packages/core/src/contracts/events.ts).

**Step 1.** Its row in the event map: `<thing>.<what happened>`, its meaning and what it carries.

```diff
+++ packages/core/src/contracts/events.ts
 export const EVENTS = {
+  "tea.finished": describeEvent<{ cups: number }>("The reader has drunk the tea"),
```

**Step 2.** The payload that it is released with, saved twice: once for the compiler, and once so that nobody changes it
unseen. From `main` on it only gains optional fields; each gets a saved payload of its own behind the old one.

```diff
+++ packages/core/src/contracts/test/saved-payloads.ts
 export const SAVED_PAYLOADS = {
+  "tea.finished": [{ cups: 1 }],
```

```diff
+++ packages/core/src/contracts/released-payloads.json
 {
+  "tea.finished": [{ "cups": 1 }],
   "book.added": [{ "bookId": "b1" }],
```

**Step 3.** Who sends it and who hears it, in the module plan, and its line in the glossary. The plan refuses an event that
nobody sends or nobody hears. The code may lag behind the plan until the wave of the module is finished. If the first
sender comes in a later wave than a listener, the line of the listener has to say so, as in `'note.changed from wave 3'`
([STACK.md](STACK.md), "The generator").

```diff
+++ docs/architecture/modules.mjs
-    { tier: 'free', slot: 'home', off: 'Nobody offers tea' }),
+    { tier: 'free', slot: 'home', off: 'Nobody offers tea', emits: ['tea.finished'], hears: ['tea.finished'] }),
```

```diff
+++ docs/GLOSSARY.md
 | Event | Meaning |
 |---|---|
+| `tea.finished` | the reader has drunk the tea |
```

**Step 4.** The sender: its manifest names the event, and its code sends it.

```diff
+++ app/src/features/tea/module.ts
-  emits: [],
+  emits: ["tea.finished"],
```

```diff
+++ app/src/features/tea/ui/tea-screen.tsx
-import { Screen } from "../../../shell/layers/index.ts";
+import { type PartProps, Screen } from "../../../shell/layers/index.ts";
+import { Button } from "../../../shell/look/index.ts";
```

```diff
+++ app/src/features/tea/ui/tea-screen.tsx
-export function TeaScreen(): ReactNode {
+export function TeaScreen({ context }: PartProps): ReactNode {
```

```diff
+++ app/src/features/tea/ui/tea-screen.tsx
       <p>{say("screen.offer")}</p>
+      <Button
+        onClick={() => {
+          context.send("tea.finished", { cups: 1 });
+        }}
+      >
+        {say("screen.drink")}
+      </Button>
```

**Step 5.** The listener: a function of the module that wants to know, loaded when the event first comes. Here the sender
hears itself, so that the example stays in one folder; as a rule it is another module.

```diff
+++ app/src/features/tea/on-tea-finished.ts
+// What this module does when the tea is finished.
+import type { ListenerOf } from "@app/core/contracts";
+import { storagePort } from "@app/platform/storage";
+import { TEA_CUP } from "./tea-cup.ts";
+
+/** Remembers the empty cup, so that the app does not open with the tea again. */
+export const onTeaFinished: ListenerOf<"tea.finished"> = async (_payload, { bodyOf }) => {
+  const saved = await bodyOf(storagePort).change(TEA_CUP, "app", () => ({ isEmpty: true }));
+  if (saved.ok) return;
+  // Not told to the reader: all it costs is that the tea is offered once more.
+  console.warn("The empty cup was not kept. docs/ERRORS.md says what the code means:", saved.error);
+};
```

```diff
+++ app/src/features/tea/module.ts
-  hears: {},
+  hears: {
+    "tea.finished": () => import("./on-tea-finished.ts").then((file) => file.onTeaFinished),
+  },
```

**Step 6.** What the button says, the card and the documents.

```diff
+++ app/src/features/tea/words/en.json
   "screen.title": "Tea",
+  "screen.drink": "Drink it",
```

```diff
+++ app/src/features/tea/words/bg.json
   "screen.title": "Чай",
+  "screen.drink": "Изпивам го",
```

```diff
+++ app/src/features/tea/README.md
-Nothing.
+Sends `tea.finished` when the reader has drunk the tea, and hears it to remember the empty cup.
```

```sh
pnpm generate
```

**Proof.**

```sh
pnpm typecheck
pnpm generate --check
pnpm test packages/core/src/contracts
```

**Forgotten.** Nothing turns red when the code of step 4 does not call `context.send`, or when step 5 is missing: the event
is then never sent, or nobody reacts. Write a test of the sender and one of the listener.

```text
Without step 1, pnpm typecheck says: "tea.finished"
Without step 2, pnpm typecheck says: Property '"tea.finished"' is missing
Without step 3, pnpm generate says: tea.finished
```

### A kind of recorded fact

**When.** Something that happens has to be known years later, for a number or for the hedgehog. It is an event first (the
recipe above), and here `shell.recorder` begins to keep it: it hears every name in the list by itself. All such facts are
one kind of record, `fact`, so there is no storage step and an older app keeps what it does not know. "Delete my reading
history" takes it along, unless `STAYING_FACTS` in `what-goes.ts` of the recorder names it. Reading itself is no
such fact: it is a session. A real one to read: any name in
[recorded-events.ts](../packages/core/src/sessions/recorded-events.ts).

**Step 1.** Its name in the list. It never leaves it again, because facts with it lie on the devices of readers. What they
hold is the payload that you have saved with the event.

```diff
+++ packages/core/src/sessions/recorded-events.ts
   "reward.earned",
+  "tea.finished",
 ] as const satisfies readonly EventName[];
```

**Step 2.** The module plan says that the recorder hears it. Its code needs no line.

```diff
+++ docs/architecture/modules.mjs
-      'companion.renamed from wave 4', 'reward.earned from wave 4', 'look.changed'] }), // answer 1
+      'companion.renamed from wave 4', 'reward.earned from wave 4', 'look.changed', 'tea.finished'] }), // answer 1
```

```sh
pnpm generate
```

**Proof.**

```sh
pnpm typecheck
pnpm test packages/core/src/sessions app/test/recorded-events app/src/shell/recorder
pnpm generate --check
```

**Forgotten.**

```text
Without step 1, pnpm test app/test/recorded-events says: tea.finished
Without step 2, pnpm test app/test/recorded-events says: tea.finished
```

### A statistic

**When.** A screen wants a number about reading that nobody calculates yet. What it counts has to be recorded already: a
session, or a fact (the recipe above). Real ones to read: any file in
[numbers/](../packages/core/src/metrics/numbers/).

**Step 1.** The number: its name for ever, its unit, and how it is calculated from the records. They are only those of the
days or the book that somebody asked for, in no order that you may rely on.

```diff
+++ packages/core/src/metrics/numbers/tea.ts
+// How much tea there was with the books.
+import { defineMetric } from "../metric.ts";
+
+/** How often the tea was finished. */
+export const teaFinished = defineMetric({
+  id: "tea.finished",
+  unit: "times",
+  calculate: ({ facts }) => facts.filter(({ what }) => what === "tea.finished").length,
+});
```

**Step 2.** Its line in the list. From now on every screen can ask `measure("tea.finished", records)`, and the kit of the
numbers asks yours what it asks all: the same number in any order, never an endless one, 0 for a new reader.

```diff
+++ packages/core/src/metrics/measure.ts
+import { teaFinished } from "./numbers/tea.ts";
 import { timeListened, timeRead, timeTotal } from "./numbers/time.ts";
```

```diff
+++ packages/core/src/metrics/measure.ts
   growthLevel,
+  teaFinished,
 ] as const;
```

**You write** a test with a reader whose days can be counted by hand, as in `numbers.test.ts`.

**Proof.**

```sh
pnpm typecheck
pnpm test packages/core/src/metrics
pnpm structure
```

**Forgotten.**

```text
Without step 1, pnpm typecheck says: Cannot find module './numbers/tea.ts'
Without step 2, pnpm structure says: packages/core/src/metrics/numbers/tea.ts is imported by nothing
```

### A failure

**When.** Something can go wrong that the reader has to know about. A mistake in our own code is not one: it is thrown and
has no code. A real one to read: any row of [errors.ts](../packages/core/src/contracts/errors.ts).

**Step 1.** Its code, with the module that can fail.

```diff
+++ packages/core/src/contracts/errors.ts
 export const ERROR_CODES = {
+  /** The tea stood too long. */
+  TEA_COLD: "feature.tea",
```

**Step 2.** The sentence and the next step, in every language, in the word files of that module.

```diff
+++ app/src/features/tea/words/en.json
   "screen.title": "Tea",
+  "error.TEA_COLD.sentence": "The tea is cold.",
+  "error.TEA_COLD.nextStep": "Make a new cup.",
```

```diff
+++ app/src/features/tea/words/bg.json
   "screen.title": "Чай",
+  "error.TEA_COLD.sentence": "Чаят е изстинал.",
+  "error.TEA_COLD.nextStep": "Направете си нов.",
```

**Step 3.** The list of failures, `docs/ERRORS.md`.

```sh
pnpm generate
```

**You write** the function that can fail. It returns `{ ok: false, error: { code: "TEA_COLD" } }`, and a screen shows that
with `FailureNote`.

**A value in the words,** such as a size or the name of a file: its name in braces in every language, `{needed}`, and a
row in `VALUES_IN_WORDS` beside the codes. The failure then needs its `values`, and `FailureNote` writes them for the
language. A new value gets its field in `SentenceValues`, and the compiler then asks how it is written: a line in
`app/src/shell/layers/failure-text.ts`.

**Proof.**

```sh
pnpm typecheck
pnpm test scripts/words
pnpm generate --check
```

**Forgotten.**

```text
Without step 2, pnpm test scripts/words says: error.TEA_COLD.nextStep
Without step 3, pnpm generate --check says: docs/ERRORS.md
```

### Free ⇄ Pro

**When.** Moni decides that a module costs something, or no longer does. The module itself is not touched. The table to
read: [tiers.ts](../packages/core/src/entitlements/tiers.ts).

**Step 1.** Its row in the Free/Pro table: `mixed` keeps the module free and sells a part of it, `pro` turns the whole off
for a reader without Pro. A module without a row is free.

```diff
+++ packages/core/src/entitlements/tiers.ts
 export const TIERS: Readonly<Record<ModuleId, Exclude<Tier, "free">>> = {
+  "feature.tea": "mixed",
```

**Step 2.** The same in the module plan, which was approved with a price in mind.

```diff
+++ docs/architecture/modules.mjs
-    { tier: 'free', slot: 'home', off: 'Nobody offers tea', emits: ['tea.finished'], hears: ['tea.finished'] }),
+    { tier: 'mixed', slot: 'home', off: 'Nobody offers tea', emits: ['tea.finished'], hears: ['tea.finished'] }),
```

**Step 3.** The card, the documents and the public texts.

```diff
+++ app/src/features/tea/README.md
-Free. Switch: release (TODO(feature.tea): choose, as in `module.ts`). When it is off, the reader notices: Nobody offers
+Free with a Pro part. Switch: release (TODO(feature.tea): choose, as in `module.ts`). When it is off, the reader notices: Nobody offers
```

```sh
pnpm generate
pnpm public:write
```

**Proof.**

```sh
pnpm generate --check
pnpm public:check
pnpm test packages/core/src/entitlements app/src/shell/registry
```

**Forgotten.**

```text
Without step 2, pnpm generate says: feature.tea
```

### A public text

**When.** The website or the store has to say something new. A fact, such as a format or an address, stands once, in
[app.config.ts](../app.config.ts); the sentences around it are in [site/pages/home](../site/pages/home/texts.ts).

**Step 1.** The text, in every language. Facts stand in braces: `{name}`.

```diff
+++ site/pages/home/en.ts
   questions: [
+    {
+      question: "Does {name} make tea?",
+      answer: "It offers a cup. You make it yourself.",
+    },
```

```diff
+++ site/pages/home/bg.ts
   questions: [
+    {
+      question: "{name} прави ли чай?",
+      answer: "Предлага ти чаша. Правиш си го ти.",
+    },
```

**Step 2.** The files made of it that are kept in the repository. The rest of the website is built each time.

```sh
pnpm public:write
```

**Proof.**

```sh
pnpm public:check
pnpm test scripts/public
```

**Forgotten.**

```text
Without step 2, pnpm public:check says: site/change-dates.json
```

### A look

**When.** The app gets another appearance: E-ink, a season. A look is one file of values with the same names as in every
other; no component changes. The one to copy: [glass.css](../app/src/shell/look/looks/glass.css) for a light look,
[dusk.css](../app/src/shell/look/looks/dusk.css) for a dark one.

**Step 1.** Its values.

```sh
cp app/src/shell/look/looks/glass.css app/src/shell/look/looks/tea.css
```

```diff
+++ app/src/shell/look/looks/tea.css
-  [data-look="glass"] {
+  [data-look="tea"] {
```

**Step 2.** Its import.

```diff
+++ app/src/shell/look/look.css
 @import "./looks/dusk.css";
+@import "./looks/tea.css";
```

**Step 3.** Its name in the list of looks.

```diff
+++ app/src/shell/look/looks.ts
-export const LOOKS = ["glass", "dusk"] as const;
+export const LOOKS = ["glass", "dusk", "tea"] as const;
```

**Step 4.** The colour of a book's page with it, for a reader who has chosen none.

```diff
+++ app/src/shell/look/page-colours.ts
-const OF_LOOK: Readonly<Record<Look, PageColour>> = { glass: "paper", dusk: "graphite" };
+const OF_LOOK: Readonly<Record<Look, PageColour>> = {
+  glass: "paper",
+  dusk: "graphite",
+  tea: "paper",
+};
```

**Step 5.** Its name and what it means, for the reader who chooses it in Settings.

```diff
+++ app/src/features/settings/ui/look-section.tsx
   dusk: { name: "look.dusk", meaning: "look.duskMeaning" },
+  tea: { name: "look.tea", meaning: "look.teaMeaning" },
```

```diff
+++ app/src/features/settings/words/en.json
   "look.glassMeaning": "Always light, as by day",
+  "look.tea": "Tea",
+  "look.teaMeaning": "Always light, as at teatime",
```

```diff
+++ app/src/features/settings/words/bg.json
   "look.glassMeaning": "Винаги светло, като през деня",
+  "look.tea": "Чай",
+  "look.teaMeaning": "Винаги светло, като на чай",
```

**You write** the values, and see them as soon as you choose the look in Settings; "automatic" knows only Glass and Dusk. The
screen matrix measures the contrast of every text (`pnpm e2e`, in the CI job `browser`).

**Proof.**

```sh
pnpm typecheck
pnpm test app/test
pnpm build
```

**Forgotten.**

```text
Without step 1, pnpm build says: looks/tea.css
Without step 2, pnpm test app/test/styles says: has to begin with @import
Without step 3, pnpm test app/test/styles says: belongs to no look
Without step 4, pnpm typecheck says: Property 'tea' is missing
Without step 5, pnpm typecheck says: Property 'tea' is missing
```

### A device

**When.** The app moves to another device, or a device offers a better way. Every door to a device is a **port**, and a
**body** is one way to fulfil it. The example is a body for the storage, the port with a command of its own. A real one to
read: [indexed-db.ts](../packages/platform/src/storage/indexed-db.ts).

**Step 1.** The body over memory, its entry in the package, its line on the card and its test, which runs the kit.

```sh
pnpm new:piece storage-body teapot
```

**You write** the device, `<name>-device.ts`: a few small functions. A body of another port is written by hand and has the
same three parts: `<body>.ts` beside the port, its entry under `exports` in
[package.json](../packages/platform/package.json), and a test that runs the kit of that port, where the device exists. Only
a composition root imports a body: `app/src/main.web.ts` or `app/src/main.android.ts`.

**Proof.**

```sh
pnpm test packages/platform/src/storage/teapot
pnpm typecheck
pnpm structure
```

**Forgotten.**

```text
Without step 1, pnpm test packages/platform/src/storage/teapot says: No test files found
```

### A way to lay out pages

**When.** Books are to be shown in another way: as fixed pages, as one long page, or by another engine in the place of ours.
A renderer gets a `Publication`, whatever the format of the file, and something to fill, as a rule an element. The example
shows one paragraph at a time as plain text, as on a card. A real one to read:
[open-pages.ts](../packages/engines/src/pages/open-pages.ts). One that scrolls and tells it through `onScroll`:
[open-roll.ts](../packages/engines/src/pages/roll/open-roll.ts).

**Step 1.** It is a module of its own, so it begins as every module does: its line in the module plan and its word in the
glossary.

```diff
+++ docs/architecture/modules.mjs
   // ── Engines ───────────────────────────────────────────────────────────────
+  m('engine.cards', 'Shows a book one paragraph at a time', ['core.locator']),
```

```diff
+++ docs/GLOSSARY.md
 | Word | Modules | Meaning |
 |---|---|---|
+| cards | `engine.cards` | show a book one paragraph at a time |
```

**Step 2.** The draft.

```sh
pnpm new:module engine.cards
```

**Step 3.** The text of a chapter. It trusts no book, whoever opened it: here everything becomes plain text, in which nothing
can run. A renderer that shows the HTML of a chapter needs the three walls of `engine.pages`.

```diff
+++ packages/engines/src/cards/plain-text.ts
+// Turns a chapter into plain text, in which nothing can run. Enough for an example that runs without a browser: `&amp;` stays
+// as it is written. A real renderer lets the browser read the chapter, `new DOMParser().parseFromString(html, "text/html")`.
+import type { ChapterText, Publication, Result } from "@app/core/contracts";
+
+const NOT_READ = /<(script|style|title)\b.*?<\/\1>/gs;
+const LINE_END = /<\/(?:p|div|li|h\d)>|<br\b[^>]*>/g;
+const TAG = /<[^>]*>/g;
+
+/** Reads the text of a chapter. It trusts no book, whoever opened it. */
+export async function readPlainText(
+  { loadChapter }: Publication,
+  chapter: number,
+): Promise<Result<ChapterText>> {
+  const loaded = await loadChapter(chapter);
+  if (!loaded.ok) return loaded;
+  const { html } = loaded.value;
+  const text = html
+    .replaceAll(NOT_READ, " ")
+    .replaceAll(/\s+/g, " ")
+    .replaceAll(LINE_END, "\n")
+    .replaceAll(TAG, "")
+    .trim();
+  const lines = [0, ...Array.from(text.matchAll(/\n/g), ({ index }) => index + 1)];
+  return { ok: true, value: { text, lines, language: /\blang="([^"]*)"/.exec(html)?.[1] ?? "" } };
+}
```

**Step 4.** What lies over the text: the marks, and what the reader selects.

```diff
+++ packages/engines/src/cards/card-marks.ts
+// What lies over the text of a card: the marks, and what the reader selects there.
+import type { OpenPages, PageMark, PagesOptions } from "@app/core/contracts";
+import { findPlace, writeLocator } from "@app/core/locator";
+
+/** What the cards fill. It stands for an element, so that this example runs without a browser. */
+export interface Slate {
+  text: string;
+  /** The letters that lie on the colour of a mark. */
+  marked: string;
+  /** Called with the words that the reader has selected. */
+  onSelect?: ((words: string) => void) | undefined;
+}
+
+/** What can be read now: a paragraph of a chapter, or the end of one. */
+export interface Card {
+  readonly chapter: number;
+  /** The text of the whole chapter, and where its paragraphs begin. */
+  readonly text: string;
+  readonly lines: readonly number[];
+  /** Where the card begins and ends in that text. */
+  readonly offset: number;
+  readonly end: number;
+}
+
+/** The marks of an open book. */
+interface OpenMarks extends Pick<OpenPages, "mark" | "seenMarks" | "deselect"> {
+  /** Draws them anew, because another text is shown. */
+  readonly draw: () => void;
+}
+
+/** Lays marks over what is shown on the slate, and tells what is selected there. */
+export function layMarks(
+  { host, dress, onSelect }: PagesOptions<Slate>,
+  look: () => Card,
+): OpenMarks {
+  let marks: readonly PageMark[] = [];
+
+  const listSeen = () => {
+    const { chapter, text, offset, end } = look();
+    return marks.flatMap((mark) => {
+      if (mark.from.chapter !== chapter) return [];
+      const [from, to] = [findPlace(text, mark.from), findPlace(text, mark.to)];
+      const isGone = from.words === "gone" || to.words === "gone";
+      const isSeen = from.offset < end && Math.max(to.offset, from.offset + 1) > offset;
+      if (isGone || !isSeen) return [];
+      const words = text.slice(Math.max(from.offset, offset), Math.min(to.offset, end));
+      return [{ mark, words }];
+    });
+  };
+  const draw = (): void => {
+    const drawn = listSeen().filter(({ mark: { tone = "" } }) => tone in dress.markColours);
+    host.marked = drawn.map(({ words }) => words).join(" ");
+  };
+  host.onSelect = (words) => {
+    const { chapter, text, offset } = look();
+    const start = text.indexOf(words, offset);
+    const placeAt = (at: number) => writeLocator(text, { chapter, offset: at });
+    onSelect?.({ words, from: placeAt(start), to: placeAt(start + words.length), down: 0 });
+  };
+  return {
+    draw,
+    mark: (next) => {
+      marks = next;
+      draw();
+    },
+    seenMarks: () => listSeen().map(({ mark: { id } }) => id),
+    deselect: () => {
+      onSelect?.(undefined);
+    },
+  };
+}
```

**Step 5.** The renderer, what it needs, its lines in the door and on the card of the module.

```diff
+++ packages/engines/src/cards/cards-renderer.ts
+// Shows a book one paragraph at a time, as plain text on a card.
+import type { Locator, OpenPages, PageRenderer, PagesShown, Result } from "@app/core/contracts";
+import { findPlace, writeLocator } from "@app/core/locator";
+import { type Card, layMarks, type Slate } from "./card-marks.ts";
+import { readPlainText } from "./plain-text.ts";
+
+/** Chooses the letter with which a card begins. */
+type ChooseStart = (text: string, lines: readonly number[]) => number;
+
+const atFirst: ChooseStart = () => 0;
+const atLast: ChooseStart = (_text, lines) => lines.at(-1) ?? 0;
+const atPlace =
+  (place: Locator): ChooseStart =>
+  (text) =>
+    findPlace(text, place).offset;
+
+/** Shows a book on cards. */
+export const cardsRenderer: PageRenderer<Slate> = {
+  open: async (options) => {
+    const { host, publication, place } = options;
+    let isOpen = true;
+    let card: Card = { chapter: 0, text: "", lines: [], offset: 0, end: 0 };
+    const { draw, ...marks } = layMarks(options, () => card);
+
+    const show = async (chapter: number, choose: ChooseStart): Promise<Result<PagesShown>> => {
+      const read = await readPlainText(publication, chapter);
+      if (!read.ok) return read;
+      const { text, lines } = read.value;
+      const offset = choose(text, lines);
+      const end = lines.find((line) => line > offset) ?? text.length;
+      card = { chapter, text, lines, offset, end };
+      if (isOpen) {
+        host.text = text.slice(offset, end);
+        draw();
+      }
+      const isEnd = end === text.length && chapter === publication.chapterCount - 1;
+      return { ok: true, value: { place: writeLocator(text, card), isEnd } };
+    };
+    const first = await show(place?.chapter ?? 0, place ? atPlace(place) : atFirst);
+    if (!first.ok) return first;
+    let shown = first.value;
+
+    // One move after another, however fast they are asked for.
+    let before: Promise<unknown> = Promise.resolve();
+    const move = (choose: () => Promise<Result<PagesShown>>): Promise<Result<PagesShown>> => {
+      const moved = before.then(choose).then((result) => {
+        if (result.ok) shown = result.value;
+        return result;
+      });
+      before = moved;
+      return moved;
+    };
+    const turn: OpenPages["turn"] = (to) => {
+      const { chapter, lines, offset, end, text } = card;
+      const isForward = to === "forward";
+      const line = isForward ? end : lines.findLast((start) => start < offset);
+      if (line !== undefined && line < text.length) return show(chapter, () => line);
+      const next = chapter + (isForward ? 1 : -1);
+      const isInBook = next >= 0 && next < publication.chapterCount;
+      if (!isInBook) return Promise.resolve({ ok: true, value: shown });
+      return show(next, isForward ? atFirst : atLast);
+    };
+    return {
+      ok: true,
+      value: {
+        ...marks,
+        shown: () => shown,
+        turn: (to) => move(() => turn(to)),
+        goTo: (to) => move(() => show(to.chapter, atPlace(to))),
+        wear: () => Promise.resolve(), // because plain text has the look of the page around it
+        readText: (chapter) => readPlainText(publication, chapter),
+        close: () => {
+          isOpen = false;
+          Object.assign(host, { text: "", marked: "", onSelect: undefined });
+        },
+      },
+    };
+  },
+};
```

```diff
+++ packages/engines/src/cards/module.ts
-  needs: ["core.contracts"],
+  needs: ["core.contracts", "core.locator"],
```

```diff
+++ packages/engines/src/cards/index.ts
+export { type Slate } from "./card-marks.ts";
+export { cardsRenderer } from "./cards-renderer.ts";
 export { engineCards } from "./module.ts";
```

```diff
+++ packages/engines/src/cards/README.md
 - `engineCards`: the manifest.
+- `cardsRenderer`: shows a book one paragraph at a time on a `Slate`.
```

**Step 6.** Its test, which runs the kit of the renderers on it. This one needs no browser. For one that does, make a test
page like [book-pages](../tests/e2e/pages/book-pages/page.ts), whose bench hears every script and every request.

```diff
+++ packages/engines/src/cards/cards-renderer.test.ts
+import { RENDERER_KIT, type RendererBench } from "@app/core/contracts/kit";
+import { cardsRenderer, type Slate } from "@app/engines/cards";
+import { describe, it } from "vitest";
+
+function createBench(): RendererBench {
+  const host: Slate = { text: "", marked: "" };
+  return {
+    open: (options) => cardsRenderer.open({ ...options, host }),
+    read: () => host.text,
+    readMarked: () => host.marked,
+    select: (words) => Promise.resolve(host.onSelect?.(words)),
+    resize: () => Promise.resolve(), // because a text without a layout has no size
+    isEmpty: () => host.text === "",
+    listEscapes: () => Promise.resolve([]), // because no text runs or asks for anything
+  };
+}
+
+describe("the renderer that shows a book on cards", () => {
+  it.each(RENDERER_KIT)("$promise", ({ run }) => run(createBench()));
+});
```

**You write** what every `TODO(engine.cards)` asks for. Which renderer shows a book is decided by the reading screen.

**Proof.**

```sh
pnpm test packages/engines/src/cards
pnpm typecheck
pnpm docs:check
pnpm structure
```

**Forgotten.** Nothing turns red without step 6: a renderer that nobody tries is not missed.

```text
Without step 1, pnpm new:module engine.cards says: engine.cards is not in
Without step 3, pnpm typecheck says: plain-text
Without step 4, pnpm typecheck says: card-marks
Without step 5, pnpm typecheck says: cardsRenderer
```

### A server route

**When.** The app has to ask our server for something new. A route is one address and what it answers. A real one to read:
[profile-record.ts](../edge/src/routes/profile-record.ts).

**Step 1.** The route, its test, its line in the list of routes, and a sample that the kit tries.

```sh
pnpm new:piece server-route teapots
```

**You write** its address, what it reads and to whom that belongs. The kit asks for the record of another reader, without
signing in and too often, and wants a refusal each time.

**Proof.**

```sh
pnpm test edge/test
pnpm typecheck
```

**Forgotten.**

```text
Without step 1, pnpm test edge/test/teapots says: No test files found
```

### A language

**When.** The app and the website are to speak one more language. The example is Esperanto, `eo`. The files begin as
copies of the English ones, so that everything runs from the first minute; then they are translated.

**Step 1.** Its code. From here on the compiler lists each place that lacks it.

```diff
+++ packages/core/src/contracts/errors.ts
-export const APP_LANGUAGES = ["en", "bg"] as const;
+export const APP_LANGUAGES = ["en", "bg", "eo"] as const;
```

**Step 2.** Its own name, where the reader chooses it. It is the same in every language.

```diff
+++ app/src/features/onboarding/words/*.json
-  "language.bg": "Български"
+  "language.bg": "Български",
+  "language.eo": "Esperanto"
```

```diff
+++ app/src/features/onboarding/ui/language-section.tsx
-const NAME_OF = { en: "language.en", bg: "language.bg" } as const satisfies Record<
+const NAME_OF = { en: "language.en", bg: "language.bg", eo: "language.eo" } as const satisfies Record<
```

**Step 3.** A word file in every module that has some.

```sh
find app/src packages/*/src -path '*/words/en.json' | sed 'p;s/en\.json$/eo.json/' | xargs -n 2 cp
find app/src -name '*-en.json' | sed 'p;s/en\.json$/eo.json/' | xargs -n 2 cp
```

The files of the second line hold the names of rewards, clothes and finds, which load later than the rest.

**Step 4.** Their line in every `words.ts`, beside the names that load later, and in the manifests that have texts but no
screen.

```diff
+++ app/src/**/words.ts
   bg: () => import("./words/bg.json"),
+  eo: () => import("./words/eo.json"),
```

```diff
+++ app/src/features/companion/later-words.ts
   bg: () => import("./room-words/room-bg.json"),
+  eo: () => import("./room-words/room-eo.json"),
```

```diff
+++ app/src/features/companion/later-words.ts
   bg: () => import("./finds/words/finds-bg.json"),
+  eo: () => import("./finds/words/finds-eo.json"),
```

```diff
+++ app/src/features/companion/later-words.ts
   bg: () => import("./wardrobe/words/clothes-bg.json"),
+  eo: () => import("./wardrobe/words/clothes-eo.json"),
```

```diff
+++ app/src/features/rewards/words.ts
   bg: () => import("./cabinet-words/cabinet-bg.json"),
+  eo: () => import("./cabinet-words/cabinet-eo.json"),
```

```diff
+++ app/src/features/profile/words.ts
   bg: () => import("./profile-words/profile-bg.json"),
+  eo: () => import("./profile-words/profile-eo.json"),
```

```diff
+++ app/src/shell/emblems/emblem-words.ts
   bg: () => import("./names/emblems-bg.json"),
+  eo: () => import("./names/emblems-eo.json"),
```

```diff
+++ packages/engines/src/**/words.ts
   bg: () => import("./words/bg.json"),
+  eo: () => import("./words/eo.json"),
```

```diff
+++ packages/core/src/contracts/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

```diff
+++ packages/platform/src/files/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

```diff
+++ packages/platform/src/identity/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

```diff
+++ packages/platform/src/net/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

```diff
+++ packages/platform/src/profile/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

```diff
+++ packages/platform/src/storage/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

**Step 5.** The website, the privacy page, the terms and the page about deleting: their texts, the name and region of the language, the letters it needs, the
sentence about the app, and the name of its owner.

```sh
cp site/pages/home/en.ts site/pages/home/eo.ts
cp site/pages/frame/en.ts site/pages/frame/eo.ts
cp site/pages/compare/en.ts site/pages/compare/eo.ts
cp site/pages/formats/en.ts site/pages/formats/eo.ts
cp site/pictures/share-en.png site/pictures/share-eo.png
cp -r site/pictures/screens/en site/pictures/screens/eo
cp site/pages/privacy/en.ts site/pages/privacy/eo.ts
cp site/pages/terms/en.ts site/pages/terms/eo.ts
cp site/pages/delete-profile/en.ts site/pages/delete-profile/eo.ts
```

```diff
+++ site/pages/home/eo.ts
-export const HOME_EN: HomeTexts = {
+export const HOME_EO: HomeTexts = {
```

```diff
+++ scripts/public/texts.ts
 import { HOME_EN } from "../../site/pages/home/en.ts";
+import { HOME_EO } from "../../site/pages/home/eo.ts";
```

```diff
+++ scripts/public/texts.ts
-export const HOME_TEXTS: Readonly<Record<AppLanguage, HomeTexts>> = { en: HOME_EN, bg: HOME_BG };
+export const HOME_TEXTS: Readonly<Record<AppLanguage, HomeTexts>> = { en: HOME_EN, bg: HOME_BG, eo: HOME_EO };
```

```diff
+++ site/pages/frame/eo.ts
-export const FRAME_EN: FrameTexts = {
+export const FRAME_EO: FrameTexts = {
```

```diff
+++ scripts/public/texts.ts
 import { FRAME_EN } from "../../site/pages/frame/en.ts";
+import { FRAME_EO } from "../../site/pages/frame/eo.ts";
```

```diff
+++ scripts/public/texts.ts
   en: FRAME_EN,
+  eo: FRAME_EO,
```

```diff
+++ site/pages/compare/eo.ts
-export const COMPARE_EN: CompareTexts = {
+export const COMPARE_EO: CompareTexts = {
```

```diff
+++ scripts/public/texts.ts
 import { COMPARE_EN } from "../../site/pages/compare/en.ts";
+import { COMPARE_EO } from "../../site/pages/compare/eo.ts";
```

```diff
+++ scripts/public/texts.ts
   en: COMPARE_EN,
+  eo: COMPARE_EO,
```

```diff
+++ site/pages/formats/eo.ts
-export const FORMATS_EN: FormatsTexts = {
+export const FORMATS_EO: FormatsTexts = {
```

```diff
+++ scripts/public/texts.ts
 import { FORMATS_EN } from "../../site/pages/formats/en.ts";
+import { FORMATS_EO } from "../../site/pages/formats/eo.ts";
```

```diff
+++ scripts/public/texts.ts
   en: FORMATS_EN,
+  eo: FORMATS_EO,
```

```diff
+++ app/package.json
     "./help-words/en": "./src/features/help/help-words/help-en.json",
+    "./help-words/eo": "./src/features/help/help-words/help-eo.json",
```

```diff
+++ scripts/public/help-words.ts
 import helpEn from "@app/app/help-words/en" with { type: "json" };
+import helpEo from "@app/app/help-words/eo" with { type: "json" };
```

```diff
+++ scripts/public/help-words.ts
   en: helpEn,
+  eo: helpEo,
```

```diff
+++ scripts/public/sub-pages.ts
 const HELP_PAGE = {
+  eo: {
+    title: "Help",
+    description: "Short answers about {name}: installing it, adding books, listening, offline use.",
+  },
```

```diff
+++ scripts/public/sub-pages.ts
 const NEWS_PAGE = {
+  eo: {
+    title: "What is new",
+    description: "Every version of {name} with its date and what changed.",
+  },
```

```diff
+++ scripts/public/lost-page.ts
   en: { lost: "This page sailed away.", back: "Back to the ship" },
+  eo: { lost: "This page sailed away.", back: "Back to the ship" },
```

```diff
+++ scripts/public/site-files.ts
   "share-en.png": "site/pictures/share-en.png",
+  "share-eo.png": "site/pictures/share-eo.png",
```

```diff
+++ site/pages/privacy/eo.ts
-export const PRIVACY_EN: PrivacyTexts = {
+export const PRIVACY_EO: PrivacyTexts = {
```

```diff
+++ scripts/public/privacy-page.ts
 import { PRIVACY_EN } from "../../site/pages/privacy/en.ts";
+import { PRIVACY_EO } from "../../site/pages/privacy/eo.ts";
```

```diff
+++ scripts/public/privacy-page.ts
   bg: PRIVACY_BG,
+  eo: PRIVACY_EO,
```

```diff
+++ site/pages/terms/eo.ts
-export const TERMS_EN: TextPageTexts = {
+export const TERMS_EO: TextPageTexts = {
```

```diff
+++ site/pages/delete-profile/eo.ts
-export const DELETE_PROFILE_EN: TextPageTexts = {
+export const DELETE_PROFILE_EO: TextPageTexts = {
```

```diff
+++ scripts/public/text-pages.ts
 import { DELETE_PROFILE_EN } from "../../site/pages/delete-profile/en.ts";
+import { DELETE_PROFILE_EO } from "../../site/pages/delete-profile/eo.ts";
```

```diff
+++ scripts/public/text-pages.ts
 import { TERMS_EN } from "../../site/pages/terms/en.ts";
+import { TERMS_EO } from "../../site/pages/terms/eo.ts";
```

```diff
+++ scripts/public/text-pages.ts
-    terms: { en: TERMS_EN, bg: TERMS_BG },
+    terms: { en: TERMS_EN, bg: TERMS_BG, eo: TERMS_EO },
```

```diff
+++ scripts/public/text-pages.ts
-    "delete-profile": { en: DELETE_PROFILE_EN, bg: DELETE_PROFILE_BG },
+    "delete-profile": { en: DELETE_PROFILE_EN, bg: DELETE_PROFILE_BG, eo: DELETE_PROFILE_EO },
```

```diff
+++ scripts/public/languages.ts
   bg: { ownName: "Български", locale: "bg-BG" },
+  eo: { ownName: "Esperanto", locale: "eo" },
```

```diff
+++ scripts/public/head.ts
   bg: ["cyrillic", "latin"],
+  eo: ["latin"],
```

```diff
+++ app.config.ts
   about: {
+    eo: {
+      tagline: "libroj kaj sonlibroj",
+      description: "Libroj kaj sonlibroj en unu loko, kun erinaco kiu kreskas dum vi legas.",
+    },
```

```diff
+++ app.config.ts
   owner: {
     name: {
+      eo: "[NAME]",
```

**Step 6.** The documents, the store texts, and the lines that have become too long.

```sh
pnpm generate
pnpm public:write
pnpm format
```

**Proof.**

```sh
pnpm test scripts/words
pnpm generate --check
pnpm public:check
pnpm build
```

**By hand.** Translate the new word files and the new pages of step 5. Then `pnpm typecheck` and `pnpm
test` list the tests whose made-up modules and pages have texts in every language: each needs its line too.

**Forgotten.**

```text
Without step 3, pnpm test scripts/words says: words/eo.json
Without step 5, pnpm test scripts/public says: fit the store in eo
```

### A book format

**When.** The app is to open files of one more kind. One engine opens one format, or a few that are close to each other. It
is found by what is in a file, never by its name, so nothing else in the app has to hear of it. The example is a tale: the
word `TALE` with a byte 0, and then chapters of exactly 1000 bytes. Without that byte it would be a text, which `engine.plain` opens. A
real one to read: [engine.fb2](../packages/engines/src/formats/fb2/README.md), from its `opener.ts` on. What the formats share is in
[engine.books](../packages/engines/src/books/README.md).

**Step 1.** Its line in the module plan. Only what stands there may be used.

```diff
+++ docs/architecture/modules.mjs
   // ── Engines ───────────────────────────────────────────────────────────────
+  m('engine.tale', 'Tales', ['core.contracts', 'engine.books'], { tier: 'free', off: 'Tales do not open' }),
```

**Step 2.** Its word in the glossary.

```diff
+++ docs/GLOSSARY.md
 | epub | `engine.epub` | opens EPUB 2/3 and KEPUB |
+| tale | `engine.tale` | opens tales |
```

**Step 3.** Its name in the list of formats: they lie together in `packages/engines/src/formats/`.

```diff
+++ scripts/shared/module-folders.ts
   "plain",
+  "tale",
```

**Step 4.** The draft, and its line among the modules that sleep. A format wakes when it is ready for readers. Until then
nobody's device fetches its opener.

```sh
pnpm new:module engine.tale
```

```diff
+++ app/src/dormant.ts
 export const DORMANT: ReadonlySet<ModuleId> = new Set<ModuleId>([
+  "engine.tale",
```

**Step 5.** The opener. It reads the file part by part and keeps none of it. Whatever is in the file, it answers and does
not throw: `READER_FILE_DAMAGED`, `READER_FILE_LOCKED` and `READER_FILE_TOO_LARGE` have their words already.

```diff
+++ packages/engines/src/formats/tale/opener.ts
+// Opens a tale: the word "TALE" with a byte 0, and then chapters of exactly 1000 bytes.
+import type { BookFile, BookOpener, Publication } from "@app/core/contracts";
+import {
+  createPublication,
+  decodeText,
+  failDamaged,
+  makeChapter,
+  makeElement,
+} from "@app/engines/books";
+
+const MARK_LENGTH = 5;
+/** In bytes, not in characters: a Cyrillic letter has two. */
+const CHAPTER_LENGTH = 1000;
+
+/** Opens tales. */
+export const taleOpener: BookOpener = {
+  open: async (file) => {
+    const mark = await file.read(0, MARK_LENGTH);
+    if (!mark.ok) return mark;
+    const chapterCount = (file.size - MARK_LENGTH) / CHAPTER_LENGTH;
+    if (chapterCount < 1 || !Number.isInteger(chapterCount)) {
+      return failDamaged("Its last chapter is cut short.");
+    }
+    return { ok: true, value: createTale(file, chapterCount) };
+  },
+};
+
+function createTale(file: BookFile, chapterCount: number): Publication {
+  const nothing = (): undefined => undefined;
+  const names = { language: "", pictureAt: nothing, goalAt: nothing };
+  return createPublication(
+    { format: "tale", title: "", authors: [] },
+    {
+      chapterCount,
+      goalAt: nothing,
+      readLists: () => Promise.resolve({ ok: true, value: { contents: [], printedPages: [] } }),
+      readChapter: async (chapter) => {
+        const from = MARK_LENGTH + chapter * CHAPTER_LENGTH;
+        const part = await file.read(from, from + CHAPTER_LENGTH);
+        if (!part.ok) return part;
+        const text = makeElement("p", {}, [decodeText(part.value)]);
+        return { ok: true, value: makeChapter(makeElement("", {}, [text]), names) };
+      },
+      loadPicture: (name) => Promise.reject(new Error(`The tale has no picture "${name}".`)),
+    },
+  );
+}
```

**Step 6.** What knows its files, and what the manifest says: where this is, and where the opener is. What knows the files of all
engines comes with the first book that is added, so it is a few comparisons; the opener comes with the first tale.

```diff
+++ packages/engines/src/formats/tale/knows-tale.ts
+// Tells a tale by its first bytes.
+import { type Bytes, charactersOf } from "@app/core/contracts";
+
+/** Says whether a file is a tale. */
+export function knowsTale(firstBytes: Bytes): boolean {
+  return charactersOf(firstBytes).startsWith("TALE\0");
+}
```

```diff
+++ packages/engines/src/formats/tale/module.ts
-  // TODO(engine.tale): the module plan names engine.books. Add each together with the code that uses it.
-  needs: ["core.contracts"],
+  needs: ["core.contracts", "engine.books"],
```

```diff
+++ packages/engines/src/formats/tale/module.ts
-  // TODO(engine.tale): say here which files are its own, and load its opener: docs/EXTENDING.md, "A book format".
+  opens: {
+    knows: () => import("./knows-tale.ts").then((file) => file.knowsTale),
+    opener: () => import("./opener.ts").then((file) => file.taleOpener),
+  },
```

**Step 7.** Its test: the kit with everything that an opener promises, tried on files of this format. Among the `foreign`
ones is a sound book of every other format that the app opens.

```diff
+++ packages/engines/src/formats/tale/opener.test.ts
+// The promises of every opener, tried on tales.
+import type { Bytes } from "@app/core/contracts";
+import { OPENER_KIT, type OpenerBench } from "@app/core/contracts/kit";
+import { fileOf } from "@app/engines/books/kit";
+import { readBook } from "@app/samples";
+import { describe, it } from "vitest";
+import { engineTale } from "./module.ts";
+
+const tellTale = (chapterCount: number): Bytes =>
+  new TextEncoder().encode(`TALE\0${"Once there was a sea.".padEnd(1000).repeat(chapterCount)}`);
+
+describe("engine.tale", () => {
+  it.each(OPENER_KIT)("$promise", async ({ run }) => {
+    const { opens } = engineTale;
+    if (opens === undefined) throw new Error("The manifest names no opener.");
+    const bench: OpenerBench = {
+      opens,
+      sound: fileOf(tellTale(2)),
+      large: fileOf(tellTale(100)),
+      damaged: fileOf(tellTale(2).slice(0, -1)),
+      foreign: [fileOf(readBook("alice"))],
+    };
+    await run(bench);
+  });
+});
```

```sh
rm packages/engines/src/formats/tale/module.test.ts
```

**Step 8.** Its part of the app, which is fetched when somebody opens a first tale. A package that only this engine uses stands in the
same line.

```diff
+++ app/build/name-chunks.ts
   { id: "engine.plain", packages: ["marked"] },
+  { id: "engine.tale", packages: [] },
```

**Step 9.** The documents that list what each module needs.

```sh
pnpm generate
```

**You write** the limits of the format, a sentence for readers in its word files, its card, and real books of this format on
[sample shelf](../samples/README.md). One of them joins the `foreign` files of every other format. Its endings stand in
`app/public/manifest.webmanifest`, its types in `android/app/src/main/AndroidManifest.xml`, and its line in
`app/src/shell/import/formats.ts`, which says that it comes later, goes. On the day it
wakes, its line in `dormant.ts` goes and its name goes to the facts of the website ("A public text").

**Proof.**

```sh
pnpm typecheck
pnpm test packages/engines/src/formats/tale scripts/shared/module-folders
pnpm structure
pnpm generate --check
```

**Forgotten.** Nothing turns red when `knows` takes a file that also another engine knows, unless that file is among the
`foreign` ones: the registry throws only when a reader opens it.

```text
Without step 1, pnpm new:module engine.tale says: engine.tale is not in
Without step 2, pnpm docs:check says: engine.tale
Without step 3, pnpm structure says: packages/engines/src/formats/tale/opener.ts is imported by nothing
Without step 5, pnpm typecheck says: Cannot find module './opener.ts'
Without step 6, pnpm test packages/engines/src/formats/tale says: The manifest names no opener.
Without step 9, pnpm generate --check says: docs/MODULES.md
```

### A sound format

**When.** Recordings of one more kind are to open. `music-metadata` reads what is in it, and the `<audio>` of the browser plays
it, so first find out whether both know it. The example is AAC as it is, without a wrapping. The place to look:
[sound-types.ts](../packages/engines/src/formats/audiofile/sound-types.ts).

**Step 1.** How the test knows it: the first bytes of such a file.

```diff
+++ packages/engines/src/formats/audiofile/knows-sound.test.ts
     ["flac", "fLaC\0"],
+    ["aac", "\xff\xf1\x50"],
```

**Step 2.** The same for the app. The name becomes the `format` of its editions, and is the usual ending of such a file.

```diff
+++ packages/engines/src/formats/audiofile/sound-types.ts
   [/^fLaC/, { format: "flac", mediaType: "audio/flac" }],
+  [/^\xff[\xf1\xf9]/, { format: "aac", mediaType: "audio/aac" }],
```

**Step 3.** Its ending, for files in a ZIP.

```diff
+++ packages/engines/src/formats/audiofile/knows-sound.ts
-export const SOUND_ENDING = /\.(?:mp3|m4[ab]|mp4|ogg|oga|opus|flac|wav)$/i;
+export const SOUND_ENDING = /\.(?:mp3|m4[ab]|mp4|ogg|oga|opus|flac|wav|aac)$/i;
```

**You write** its name in the sentence for readers (`words/` of the engine), and you listen to a real file of this kind on a
phone. A format that the browser does not play needs a decoder of its own: that is another piece of work.

**Proof.**

```sh
pnpm typecheck
pnpm test packages/engines/src/formats/audiofile
```

**Forgotten.** Nothing turns red without step 3: a ZIP of such files is then not known.

```text
Without step 2, pnpm test packages/engines/src/formats/audiofile says: aac
```

### A catalogue

**When.** Readers want free books in one more language. The lists come with the app, so a search asks nobody. A real one to
read: [reading-bg.json](../app/src/features/catalogues/lists/reading-bg.json). The example is German, with one book of each kind.

**Step 1.** Its name in both languages of the app, alone and above its covers.

```diff
+++ app/src/features/catalogues/later-words/free-en.json
   "in.en": "In English",
+  "in.de": "In German",
```

```diff
+++ app/src/features/catalogues/later-words/free-en.json
   "language.en": "English",
+  "language.de": "German",
```

```diff
+++ app/src/features/catalogues/later-words/free-bg.json
   "in.en": "На английски",
+  "in.de": "На немски",
```

```diff
+++ app/src/features/catalogues/later-words/free-bg.json
   "language.en": "Английски",
+  "language.de": "Немски",
```

**Step 2.** The language itself. From here on the compiler asks for its lists.

```diff
+++ app/src/features/catalogues/free-book.ts
-export const LIST_LANGUAGES = ["bg", "en"] as const;
+export const LIST_LANGUAGES = ["bg", "en", "de"] as const;
```

**Step 3.** Its two lists: number or name in the library, title, author, kilobytes or minutes, and the topics as bits.

```diff
+++ app/src/features/catalogues/lists/reading-de.json
+[[2229, "Faust: Der Tragödie erster Teil", "Johann Wolfgang von Goethe", 330, 64]]
```

```diff
+++ app/src/features/catalogues/lists/listening-de.json
+[["faust1_1111_librivox", "Faust I", "Johann Wolfgang von Goethe", 240, 64]]
```

```diff
+++ app/src/features/catalogues/load-lists.ts
     en: () => import("./lists/reading-en.json"),
+    de: () => import("./lists/reading-de.json"),
```

```diff
+++ app/src/features/catalogues/load-lists.ts
     en: () => import("./lists/listening-en.json"),
+    de: () => import("./lists/listening-de.json"),
```

**Step 4.** How LibriVox calls the language. Project Gutenberg calls it `de`, as we do.

```diff
+++ scripts/free-books/librivox.ts
   Bulgarian: "bg",
+  German: "de",
```

**You write** nothing by hand into the lists after that: `pnpm lists:write <folder>` fetches what the libraries have and makes all of
them anew. `scripts/free-books/choose.ts` keeps out every book whose author or translator has not been dead for 70 years.

**Proof.**

```sh
pnpm typecheck
pnpm test app/src/features/catalogues scripts/free-books
```

**Forgotten.** Without step 4 nothing turns red: the next lists have no German recordings.

```text
Without step 1, pnpm typecheck says: in.de
Without step 3, pnpm typecheck says: Property 'de' is missing
```

### A file for another reader

**When.** Readers have a device or a program that opens none of the formats that a book can become. Everything before the
last step is done already: the writer gets the book chapter by chapter, as paragraphs or as a clean tree, and its pictures
in a form that every device shows. The example is Textile, a text with signs. A real one to read:
[write-text.ts](../packages/engines/src/convert/text/write-text.ts), and for a format with pictures
[write-fb2.ts](../packages/engines/src/convert/text/write-fb2.ts).

**Step 1.** A small book, there and back.

```diff
+++ packages/engines/src/convert/convert-book.test.ts
+it("a Textile file has the signs of its headings", async () => {
+  const bytes = await convert(await openSample("alice"), "textile");
+  expect(new TextDecoder().decode(bytes)).toMatch(/^h[1-6]\. .*Rabbit/m);
+});
+
 it("says what a novel can become", async () => {
```

**Step 2.** The format, in the order in which it is offered.

```diff
+++ packages/core/src/convert/targets.ts
   md: { ending: ".md", mediaType: "text/markdown", hasPictures: false },
+  textile: { ending: ".textile", mediaType: "text/plain", hasPictures: false },
```

**Step 3.** Its writer.

```diff
+++ packages/engines/src/convert/text/write-textile.ts
+// Writes a book as Textile: a text in which a heading begins with "h1. ".
+import type { Result } from "@app/core/contracts";
+import { TARGET_FORMATS } from "@app/core/convert";
+import { type Block, plainText } from "../blocks/block.ts";
+import { loadBlocks } from "../blocks/load-blocks.ts";
+import type { Writer } from "../wishes.ts";
+
+function writeBlock(block: Block): string {
+  if (block.kind !== "text") return "";
+  const text = plainText(block.content);
+  if (block.role.name !== "heading") return text;
+  return `h${String(block.role.level)}. ${text.replaceAll("\n", " ")}`;
+}
+
+/** Writes a Textile file. */
+export const writeTextile: Writer = async ({
+  content,
+  onChapter,
+  signal,
+}): Promise<Result<Blob>> => {
+  const parts: string[] = [];
+  for (let chapter = 0; chapter < content.chapterCount && !signal.aborted; chapter += 1) {
+    const read = await loadBlocks(content, chapter, { mayAddTitles: true });
+    if (!read.ok) return read;
+    parts.push(...read.value.map(writeBlock).filter((block) => block !== ""));
+    onChapter(chapter + 1);
+  }
+  const { mediaType } = TARGET_FORMATS.textile;
+  return { ok: true, value: new Blob([parts.join("\n\n")], { type: mediaType }) };
+};
```

```diff
+++ packages/engines/src/convert/convert-book.ts
 import { writeText } from "./text/write-text.ts";
+import { writeTextile } from "./text/write-textile.ts";
```

```diff
+++ packages/engines/src/convert/convert-book.ts
   md: writeText,
+  textile: writeTextile,
```

```diff
+++ packages/engines/src/convert/pictures/picture-shelf.ts
   md: [],
+  textile: [],
```

**Step 4.** Its name and what it is good for, in every language.

```diff
+++ app/src/features/converter/later-words/sheet-en.json
   "md.note": "Text with headings, for notes.",
+  "textile": "Textile",
+  "textile.note": "Text with signs, for websites.",
```

```diff
+++ app/src/features/converter/later-words/sheet-bg.json
   "md.note": "Текст със заглавия, за бележки.",
+  "textile": "Textile",
+  "textile.note": "Текст със знаци, за сайтове.",
```

**A format for recordings** is another matter: a row with a `SoundTarget` in `targets.ts`, and a `Packing` in
[make-sound.ts](../packages/engines/src/convert/sound/make-sound.ts) that reads and writes its packets without unpacking them.

**You write** which devices take it, in its note, and you open a converted book on a real one. A format with pictures says in
`ALLOWED` ([picture-shelf.ts](../packages/engines/src/convert/pictures/picture-shelf.ts)) which kinds its readers can show.

**Proof.**

```sh
pnpm typecheck
pnpm test packages/engines/src/convert packages/core/src/convert app/src/features/converter
```

**Forgotten.**

```text
Without step 3, pnpm typecheck says: textile
Without step 4, pnpm typecheck says: textile
```

### A dictionary format

**When.** Readers have dictionaries in one more form. What is kept on the device stays the same whatever the form: a list of
the words, and the texts as they came. So a form only says where each text lies. The example is a table of two columns.
A real one to read: [dictd.ts](../packages/engines/src/dictionary/dictd.ts).

**Step 1.** A small dictionary of this form, from its file to the meaning of a word.

```diff
+++ packages/engines/src/dictionary/dictionaries.test.ts
   it("can lie in a ZIP, in a folder and beside other files", async () => {
+    const table = "таралеж\tмалко животно с бодли\nrabbit\ta small animal\n";
+    const words = await open([fileOf("words.tsv", new Blob([table]))]);
+    expect(await look(words, "rabbits")).toEqual([["rabbit", "a small animal"]]);
```

**Step 2.** The form. `read` gets all files of the reader and leaves out those that are not its own. When one is broken it
throws, and the reader is told which files were not taken.

```diff
+++ packages/engines/src/dictionary/word-table.ts
+// A table of two columns: on each line a word, a tab, and what it means.
+import { type DictionaryFormat, type ReadDictionary, stemOf } from "./format.ts";
+import type { Entry } from "./index-file.ts";
+import type { NamedFile } from "./named-files.ts";
+import { readPart } from "./unpack.ts";
+
+/** A text is found by its place in the file, in bytes, so each line is measured as it was written. */
+function readLines(table: string): readonly Entry[] {
+  const measure = (text: string): number => new TextEncoder().encode(text).length;
+  let lineAt = 0;
+  return table.split("\n").flatMap((line) => {
+    const [word = "", text] = line.split("\t");
+    const from = lineAt + measure(`${word}\t`);
+    lineAt += measure(`${line}\n`);
+    return text === undefined ? [] : [{ word, from, bytes: measure(text) }];
+  });
+}
+
+async function readOne(file: NamedFile): Promise<ReadDictionary> {
+  const table = new TextDecoder().decode(await readPart(file, 0, file.size));
+  return { name: stemOf(file.name), entries: readLines(table), texts: file, types: "m" };
+}
+
+/** The form of a table. */
+export const wordTable: DictionaryFormat = {
+  read: async (files) => Promise.all(files.filter(({ name }) => /\.tsv$/i.test(name)).map(readOne)),
+};
```

**Step 3.** Its place in the list.

```diff
+++ packages/engines/src/dictionary/add-dictionary.ts
 import { streamOf, UnreadableFile, unpackToBlob } from "./unpack.ts";
+import { wordTable } from "./word-table.ts";
```

```diff
+++ packages/engines/src/dictionary/add-dictionary.ts
-const FORMATS: readonly DictionaryFormat[] = [starDict, dictd];
+const FORMATS: readonly DictionaryFormat[] = [starDict, dictd, wordTable];
```

**You write** its name where the app says which dictionaries it takes (`words/` of `feature.lookup`), and you try a real one of
this form. When its texts are marked up in a way of their own, that way gets a letter in
[read-meaning.ts](../packages/engines/src/dictionary/read-meaning.ts), which decides what of it reaches the page.

**Proof.**

```sh
pnpm typecheck
pnpm test packages/engines/src/dictionary
```

**Forgotten.**

```text
Without step 3, pnpm test packages/engines/src/dictionary says: DICTIONARY_NOT_TAKEN
```

### A voice

**When.** Something else is to read aloud: the voice of another device, or one that the reader brings along. Everything
above it stays as it is: `engine.speech` cuts the sentences and `feature.readaloud` has the buttons. The example is a
teapot that whistles. A real one to read: [web.ts](../packages/platform/src/voice/web.ts).

**Step 1.** The body. It names its voices and says one piece behind the other. Of a piece that was hushed it tells nothing more.

```diff
+++ packages/platform/src/voice/teapot.ts
+// The body for a teapot, which whistles one text at a time and keeps no list of its own.
+import type { Speaker, SpokenPiece, Voice, VoiceHears, VoicePort } from "./port.ts";
+
+/** What of the teapot is used. */
+export interface Teapot {
+  readonly voices: readonly Voice[];
+  /** Whistles a text, and tells once how that came to its end. */
+  readonly whistle: (piece: SpokenPiece, tell: (how: WhistleEnd) => void) => void;
+  /** Is silent at once. */
+  readonly cool: () => void;
+}
+
+/** How a text came to its end. */
+export type WhistleEnd = "ended" | "failed" | "interrupted";
+
+function beginOn(teapot: Teapot, hears: VoiceHears): Speaker {
+  let waiting: readonly SpokenPiece[] = [];
+  let isEnded = false;
+
+  function whistleNext(): void {
+    const [piece] = waiting;
+    if (piece === undefined) return;
+    teapot.whistle(piece, (how) => {
+      if (waiting[0] !== piece) return; // it was hushed meanwhile
+      waiting = how === "ended" ? waiting.slice(1) : [];
+      if (how === "interrupted") hears.interrupted();
+      else hears[how](piece.id);
+      whistleNext();
+    });
+    hears.began(piece.id);
+  }
+  function hush(): void {
+    if (waiting.length === 0) return;
+    waiting = [];
+    teapot.cool();
+  }
+  return {
+    say: (piece) => {
+      if (isEnded) return;
+      waiting = [...waiting, piece];
+      if (waiting.length === 1) whistleNext();
+    },
+    hush,
+    end: () => {
+      hush();
+      isEnded = true;
+    },
+  };
+}
+
+/** Creates the body for a teapot. */
+export function createTeapotVoice(teapot: Teapot): VoicePort {
+  let last: Speaker | undefined;
+  return {
+    voices: () => Promise.resolve(teapot.voices),
+    begin: (hears) => {
+      last?.end();
+      last = beginOn(teapot, hears);
+      return last;
+    },
+  };
+}
```

**Step 2.** Its test, which runs the kit of the port on a device that is made up.

```diff
+++ packages/platform/src/voice/teapot.test.ts
+// The teapot body keeps the promises of the kit, on a teapot that is made up.
+import { describe, expect, it } from "vitest";
+import { createTeapotVoice, type WhistleEnd } from "./teapot.ts";
+import { BENCH_VOICES, VOICE_KIT, type VoiceBench } from "./test/kit.ts";
+
+function createBench(): VoiceBench {
+  let now: { readonly text: string; readonly tell: (how: WhistleEnd) => void } | undefined;
+  const come = (how: WhistleEnd): void => {
+    const whistled = now;
+    now = undefined;
+    whistled?.tell(how);
+  };
+  const body = createTeapotVoice({
+    voices: BENCH_VOICES,
+    whistle: ({ text }, tell) => {
+      now = { text, tell };
+    },
+    cool: () => {
+      now = undefined;
+    },
+  });
+  return {
+    body,
+    saying: () => now?.text,
+    finish: () => {
+      come("ended");
+    },
+    fail: () => {
+      come("failed");
+    },
+    interrupt: () => {
+      come("interrupted");
+    },
+  };
+}
+
+describe("the teapot body", () => {
+  it("has a kit to keep", () => {
+    expect(VOICE_KIT).not.toHaveLength(0);
+  });
+
+  it.each(VOICE_KIT)("$promise", ({ run }) => run(createBench()));
+});
```

**Step 3.** Its entry in the package, so that a composition root can import it, and its line on the card.

```diff
+++ packages/platform/package.json
     "./voice/late": "./src/voice/late.ts",
+    "./voice/teapot": "./src/voice/teapot.ts",
```

```diff
+++ packages/platform/src/voice/README.md
 `joinVoices` from `./voice/joined` puts our own voices (`OwnVoices`) beside such a body, `keepFiles` (`FileTools`) from `./voice/kept-files` keeps their files; `readAppFiles` from `./voice/app-files` opens those that are in the app. The kit, for tests: `VOICE_KIT`, `VoiceBench`, `BENCH_VOICES` from `./voice/kit`.
+`createTeapotVoice` with `Teapot` and `WhistleEnd` from `./voice/teapot` is the body for a teapot.
```

**You write** the line in `app/src/main.web.ts` or `app/src/main.android.ts` that takes this body, inside `createLateVoice`.
Then you listen to a page of a real book. Voices that are fetched
first, as ours are, come beside it with `joinVoices`, and `more` tells the sheet about them. **A voice that sends
the text to a server** first needs the reader's yes, and a sentence on the privacy page: today the app sends nothing to anyone.

**Proof.**

```sh
pnpm typecheck
pnpm test packages/platform/src/voice
```

**Forgotten.** Without step 3 nothing here turns red, but `pnpm docs:check` misses the line on the card.

```text
Without step 1, pnpm test packages/platform/src/voice says: teapot
```

## What comes later

These sockets of [PLAN.md](PLAN.md) §4 have no recipe yet. They come with the first module that needs them. When the module
in the table is built, `pnpm test:recipes` is red until its recipe stands above.

| Socket | Comes with | Wave |
|---|---|---|
| A hedgehog item or gift | `core.items` | 4 |
| A place to export to | `feature.noteexport` | 6 |
| A place to sync with | `feature.sync` | 6 |
| An AI service | `engine.ai` | 7 |
