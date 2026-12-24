# shell.words

## What it is for
Every text the reader sees, in the reader's language. It begins with the language they chose, else the first of the
device's that the app has, else English; it loads the texts of a module when that is first drawn, and changes all of them
at once. No library stands behind it: the texts are flat, and looking up a key needs none.

## Its door
`app/src/shell/words/index.ts`.
- `useWords(files)`: gives `say`, which returns the text of a key. A key that is not in the word files does not compile.
- `useLanguage()`: the language and the function that changes it, like `useState`. Its answer is a `Result`; a component
  shows a failure. `Say`: the type of `say`.
- For the shell only: `startWords` and `WordsContext`, which `show-app.tsx` uses once; `useAppWords` and `Words`, with
  which `shell.layers` loads the texts of a part beside its code. `LANGUAGE`: how the choice is stored.
- `writeBytes(bytes, language)`: a size, such as "12.6 MB". `shellWords`: the manifest. `wordsWords`: its own texts.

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
from the thing to its key. `pnpm test` finds a key that nobody uses, a failure without words, and a line of `words.ts` that
loads another file than its own.
**A language.** Its code in `APP_LANGUAGES` (`core.contracts`). The compiler then asks every `defineWords` for its line, and
each line for its file and its texts.
**Dates, plurals.** Not needed yet. They come from the browser's own `Intl`, as in `write-bytes.ts`.

`words-store.ts` decides, `loaded-texts.ts` remembers, `language.ts` names the languages, `use-words.ts` is all of React.

## How to remove it
It cannot be removed: every screen speaks through it.
