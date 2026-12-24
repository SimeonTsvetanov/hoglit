# TOUR — the app in one hour

This is for a reader who knows TypeScript and has never seen this repository. It names ten files, in an order that makes
each one explain the next: from the first line that runs to a check that refuses a wrong import. Open each file, read it
from top to bottom, and come back. Follow no other import yet; about six minutes for each is enough.

**What you see at the end** is small: an app that opens, greets a new reader, shows an empty shelf and has settings. It
cannot open a book yet. What is there already is the frame that every later part goes into, so this is the best moment to
learn it.

To look at it while you read: `pnpm install`, then `pnpm -F @app/app dev`.

## The ten files

**1. [app/src/main.web.ts](../app/src/main.web.ts): the app starts here.** It chooses the **bodies**, for the records, the
files and the window, and hands them to the app. No other file of the app may name a body. That is why the Android app can
be the same app with one other file like this one. Around that stand the versions of the app: the first lines begin to
listen for a new one, before anything is waited for, and the last line keeps this one on the device, so that the finished
app opens without a connection.

**2. [app/src/start-app.ts](../app/src/start-app.ts): what every start has in common.** Look at how each body is bound to
its **port**, the interface that the rest of the code knows, and at what happens to a switch that cannot be read: it
counts as on, and the failure is handed on. Damaged data never keeps anyone from reading a book. The list it starts,
`MODULES`, stands in [modules.ts](../app/src/modules.ts): a screen, an engine or a door to the device without a line there
is not in the app. A rule of `core` needs none, because whoever uses it imports it.

**3. [app/src/shell/registry/registry.ts](../app/src/shell/registry/registry.ts): the modules held together.** The
registry gets the list and the switches, and answers which modules are on. Notice what it does not have: an import of a
feature. It reads only what each module says about itself, so a module can be taken out without a change here.

**4. [packages/core/src/contracts/manifest.ts](../packages/core/src/contracts/manifest.ts): what a module says about
itself.** A **manifest** is plain data: what the module does, what it needs, which events it sends and hears, what the
reader notices when it is off. The documents, the screens and many tests are made from it. See how much the types refuse:
a forgotten field does not compile.

**5. [packages/core/src/contracts/result.ts](../packages/core/src/contracts/result.ts): how something fails.** Work that
can fail for a reason the reader may meet, such as a full disk, returns a `Result`. A mistake in our code is thrown. The
code in a `Failure` leads to a sentence and a next step in every language, in
[ERRORS.md](ERRORS.md); a test fails when one is missing.

**6. [packages/platform/src/storage/port.ts](../packages/platform/src/storage/port.ts): a door to the device.** Five
functions are all the app knows about keeping records; files have a port of their own beside it,
[files/port.ts](../packages/platform/src/storage/files/port.ts). Read the comment of `change`: it says why reading and
writing are one step, and what happens to a field that a newer version wrote. Then look for the function that deletes a
fact. There is none, and that is the design: what the reader has read is only ever added to. The one exception,
"Delete my reading history", has a door of its own, [eraser-port.ts](../packages/platform/src/storage/eraser-port.ts),
and lint lets one file through it.

**7. [packages/platform/src/storage/test/kit.ts](../packages/platform/src/storage/test/kit.ts): the promises of that door.**
A **kit** is a list of promises, each with the code that tries it, and every body has to keep them all. The same list runs
on the storage in memory, and in a real browser on the database there:
[kit.spec.ts](../tests/e2e/pages/storage/kit.spec.ts). One folder above the kit,
[kit.test.ts](../packages/platform/src/storage/kit.test.ts) runs it on bodies that are broken on purpose, because a check
that has never failed proves nothing. How old data gets its new form is in the
[storage steps](../packages/platform/src/storage/steps/list.ts), one small file for each change.

**8. [app/src/features/library/module.ts](../app/src/features/library/module.ts): a screen joins the app.** This is a real
manifest. The line under `slots` gives the screen a name, `main.shelf`, and says how to load it. Nobody imports the
screen: the shell finds it by that name and loads its code when it is needed, so the first screen stays small.

**9. [app/src/features/library/ui/shelf-screen.tsx](../app/src/features/library/ui/shelf-screen.tsx): the screen itself.**
Look for a sentence in English: there is none. `say("shelf.title")` takes it from the
[word file](../app/src/features/library/words/en.json) of this module in the reader's language, and a key that does not
exist fails the type check. The button to the settings asks first whether they are in this build.

**10. [scripts/structure/module-rules.ts](../scripts/structure/module-rules.ts): a rule that holds itself.** "A feature
never imports another feature" is easy to write down and easy to forget. Here it is code, `separateFeatures`, and its
message says what to do instead. The files in [tests/structure](../tests/structure/) break such rules on purpose, so we
know that the check would notice. `pnpm verify` runs this and all the others (`PLAN.md` §8).

## Try it

Ten minutes that teach more than another file:

1. In `app/src/features/library/module.ts`, write `import "../settings/index.ts";` and run `pnpm structure`.
2. Take the import out again. Rename a key in `app/src/features/library/words/en.json` and run `pnpm typecheck`.
3. Put it back, and run `pnpm verify`.

## What is not there yet

Nobody can open a book, listen to one, or meet the hedgehog. These come in seven waves; after each the app is complete in
itself ([ARCHITECTURE.md](ARCHITECTURE.md) §11). The first brings a book on the screen, and this tour will then follow it from
the file to the page. The hedgehog that grows comes with the fourth, and the tour ends with it. There is no Android
app yet either, only the place for it.

[MODULES.md](MODULES.md) lists every module and says which ones are built.

## Where to go next

- To add something: [EXTENDING.md](EXTENDING.md), one recipe for each kind of thing.
- A word you do not know: [GLOSSARY.md](GLOSSARY.md). Why something is as it is: [DECISIONS.md](DECISIONS.md).
- One module: the `README.md` in its folder. It has the same seven headings everywhere.
- The rules of writing code here: [PLAN.md](PLAN.md) §6. The tools: [STACK.md](STACK.md).
