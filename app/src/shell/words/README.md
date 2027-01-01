# shell.words

## What it is for
Every text the reader sees, in the reader's language. It begins with the language they chose, else the first of the
device's that the app has, else English; it loads the texts of a module when that is first drawn, and changes all of them
at once. No library stands behind it: the texts are flat, and looking up a key needs none.

## Its door
`app/src/shell/words/index.ts`.
- `useWords(files)`: gives `say`, which returns the text of a key. A key that is not in the word files does not compile.
- `useSayCount(files)`: "1 minute", "2 minutes". `useSayPercent()`: "34%". `fillText`: other values in a text.
- `useLaterWords(files)`: loads texts that only a rare screen needs, beside those of the manifest.
- `useLanguage()`: the language and the function that changes it; a component shows its failure. `Say`: the type of `say`.
- For the shell only: `startWords` and `WordsContext`, which `show-app.tsx` uses once; `useAppWords` and `Words`, with
  which `shell.layers` loads the texts of a part beside its code. `LANGUAGE`: how the choice is stored.
- Values as text: `writeBytes`, `writeSeconds`, `writeMinutes`, `writeDays`, `writeHour`, `writeClock`, `writeCount`, `writeDay`, `writeMonth`,
  `writeShortMonth`, `writeWeekdays`. `shellWords`: the manifest. `wordsWords`: its own texts.

## Hears and sends
Nothing. Its own failure is `WORDS_NOT_LOADED`: some texts did not come, and nothing has changed.

## Data it owns
The kind `language`: one record, `app`, from the reader's first choice on. The texts of a module belong to that module.

## Switches
None: without it no screen can say anything.

## How to extend it
**The texts of a module.** Two files, `words/en.json` and `words/bg.json`, flat: `{ "shelf.title": "Shelf" }`. A `words.ts`
beside them, copied from any module, and its export under `words` in the manifest. A key says what the text is for:
`shelf.title` for a screen, or one plain word, `title`, in a module with at most one. Two beginnings are taken:
`public.…` for the website and `error.<CODE>.…` for a failure. Write a key out where it is used; for a list make a table
from the thing to its key. `pnpm test` finds an unused key, a failure without words, and a line that loads a wrong file.
**A language.** Its code in `APP_LANGUAGES` (`core.contracts`). The compiler then asks for every line, file and text.
**A text that counts** has a key for each form, `minutes.one` and `minutes.other`, with `{count}` in it; one without all forms
does not compile. **A date, an amount:** `write-date.ts`, `write-amount.ts`, from `Intl`.
`words-store.ts` decides, `loaded-texts.ts` remembers, `use-words.ts` is all of React, `counted-text.ts` writes numbers.

## How to remove it
It cannot be removed: every screen speaks through it.
