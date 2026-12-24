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
(`main.`, `sheet.`, `full.`, `companion.`, `alert.`), and the shell decides on which page that is. A real one to read:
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

**Step 1.** The component: a `section` with an `h2` that names it.

```diff
+++ app/src/features/tea/ui/tea-section.tsx
+// The section of this module in Settings.
+import { type ReactNode, useId } from "react";
+import { useWords } from "../../../shell/words/index.ts";
+import { teaWords } from "../words.ts";
+
+/** Says which tea there is. */
+export function TeaSection(): ReactNode {
+  const say = useWords(teaWords);
+  const titleId = useId();
+  return (
+    <section aria-labelledby={titleId}>
+      <h2 id={titleId}>{say("section.title")}</h2>
+      <p>{say("section.kind")}</p>
+    </section>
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

**Step 3.** One field in the manifest. The screen Settings draws the sections of all modules that are on, in the order of
`MODULES`.

```diff
+++ app/src/features/tea/module.ts
   words: teaWords,
+  settings: () => import("./ui/tea-section.tsx").then((file) => file.TeaSection),
```

**Step 4.** The way to the privacy page stays the last section: the draft put the new module behind it.

```diff
+++ app/src/modules.ts
+  featureTea,
   // Last, against the alphabet: Settings shows the sections in this order, and what can be set comes before what is read.
   featureHelp,
-  featureTea,
```

**Proof.**

```sh
pnpm typecheck
pnpm test scripts/words app/test/settings-order
```

**Forgotten.**

```text
Without step 1, pnpm test scripts/words says: section.title
Without step 2, pnpm typecheck says: "section.kind"
Without step 3, pnpm structure says: app/src/features/tea/ui/tea-section.tsx is imported by nothing
Without step 4, pnpm test app/test/settings-order says: Move its line in app/src/modules.ts above the comment there
```

### A kind of record

**When.** A feature has to remember something. Each kind of record begins with a **storage step**, which gives it its
version; a later step can change its meaning. A real one to read:
[first-run.ts](../app/src/features/onboarding/first-run.ts). How to change an old kind:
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

**Step 6.** The lock. From `main` the step reaches readers, and what it did to their records can never be taken back. So its
fingerprint is written down, last of all: afterwards a change of the step or of its saved copy fails.

One exception: when nobody can write the kind before the app opens its first book, put the name of the step into
`waitForFirstBook` in `released-steps.json` instead ([STACK.md](STACK.md), "The lock on storage steps"). The step may then
change until the app can open books.

```sh
pnpm steps:record
```

**Proof.**

```sh
pnpm test packages/platform/src/storage/steps app/test/stored-kinds scripts/released-steps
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
Without step 6, pnpm test scripts/released-steps says: is not recorded. When it is finished, run `pnpm steps:record`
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
-  needs: ["shell.layers", "shell.words"],
+  needs: ["platform.storage", "shell.layers", "shell.words"],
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

**Step 2.** Who sends it and who hears it, in the module plan, and its line in the glossary. The plan refuses an event that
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

**Step 3.** The sender: its manifest names the event, and its code sends it.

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

**Step 4.** The listener: a function of the module that wants to know, loaded when the event first comes. Here the sender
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

**Step 5.** What the button says, its module `shell.look` under `needs`, the card and the documents.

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
+++ app/src/features/tea/module.ts
-  needs: ["platform.storage", "shell.layers", "shell.words"],
+  needs: ["platform.storage", "shell.layers", "shell.look", "shell.words"],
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

**Forgotten.** Nothing turns red when the code of step 3 does not call `context.send`, or when step 4 is missing: the event
is then never sent, or nobody reacts. Write a test of the sender and one of the listener.

```text
Without step 1, pnpm typecheck says: "tea.finished"
Without step 2, pnpm generate says: tea.finished
Without step 5, pnpm structure says: shell.look
```

### A kind of recorded fact

**When.** Something that happens has to be known years later, for a number or for the hedgehog. It is an event first (the
recipe above), and here `shell.recorder` begins to keep it: it hears every name in the list by itself. All such facts are
one kind of record, `fact`, so there is no storage step and an older app keeps what it does not know. Reading itself is no
such fact: it is a session. A real one to read: any name in
[recorded-events.ts](../packages/core/src/sessions/recorded-events.ts).

**Step 1.** Its name in the list. It never leaves it again, because facts with it lie on the devices of readers.

```diff
+++ packages/core/src/sessions/recorded-events.ts
   "look.changed",
+  "tea.finished",
 ] as const satisfies readonly EventName[];
```

**Step 2.** One fact as it is stored from today on. The line never changes. An event that later loses or changes a field
does not compile against it, so whoever reads old facts can rely on their fields.

```diff
+++ packages/core/src/sessions/test/saved-facts.ts
 export const SAVED_FACTS = {
+  "tea.finished": { cups: 1 },
```

**Step 3.** The module plan says that the recorder hears it. Its code needs no line.

```diff
+++ docs/architecture/modules.mjs
-      'companion.renamed', 'look.changed'] }), // answer 1
+      'companion.renamed', 'look.changed', 'tea.finished'] }), // answer 1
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
Without step 1, pnpm typecheck says: '"tea.finished"' does not exist in type
Without step 2, pnpm typecheck says: Property '"tea.finished"' is missing
Without step 3, pnpm test app/test/recorded-events says: tea.finished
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

**Step 3.** What Pro gives, on the public page, in every language.

```diff
+++ site/pages/home/en.ts
     pro: {
+      "feature.tea": "A second cup of tea; the first one is free",
```

```diff
+++ site/pages/home/bg.ts
     pro: {
+      "feature.tea": "Втора чаша чай; първата е безплатна",
```

**Step 4.** The card, the documents and the public texts.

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
Without step 3, pnpm public:check says: has no line for feature.tea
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

**You write** the values. To see them, make the name the `DEFAULT_CHOICE` in `app/src/shell/look/look-choice.ts` for a
while: "automatic" knows only Glass and Dusk. The screen matrix measures the contrast of every text (`pnpm e2e`, in the
CI job `browser`).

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
```

**Step 4.** Their line in every `words.ts`, and in the three manifests that have texts but no screen.

```diff
+++ app/src/**/words.ts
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
+++ packages/platform/src/storage/module.ts
     bg: () => import("./words/bg.json"),
+    eo: () => import("./words/eo.json"),
```

**Step 5.** The website and the privacy page: their texts, the name and region of the language, the letters it needs, the
sentence about the app, and the name of its owner.

```sh
cp site/pages/home/en.ts site/pages/home/eo.ts
cp site/pages/privacy/en.ts site/pages/privacy/eo.ts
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

**By hand.** Translate the new word files, the new home page and the new privacy page. Then `pnpm typecheck` and `pnpm
test` list the tests whose made-up modules and pages have texts in every language: each needs its line too.

**Forgotten.**

```text
Without step 3, pnpm test scripts/words says: words/eo.json
Without step 5, pnpm test scripts/public says: fit the store in eo
```

## What comes later

These sockets of [PLAN.md](PLAN.md) §4 have no recipe yet. The interfaces of the first two are there, `BookOpener` and
`PageRenderer`; the others come with the first module that needs them. When the module in the table is built,
`pnpm test:recipes` is red until its recipe stands above.

| Socket | Comes with | Wave |
|---|---|---|
| A book format | `engine.epub` | 1 |
| A way to lay out pages | `engine.pages` | 1 |
| A statistic | `core.metrics` | 1 |
| A sound format | `engine.audiofile` | 2 |
| A voice | `engine.speech` | 3 |
| A dictionary format | `engine.dictionary` | 3 |
| A hedgehog item or gift | `core.items` | 4 |
| A catalogue | `feature.catalogues` | 5 |
| A place to export to | `feature.noteexport` | 6 |
| A file for another reader | `core.convert` | 6 |
| A place to sync with | `feature.sync` | 6 |
| An AI service | `engine.ai` | 7 |
