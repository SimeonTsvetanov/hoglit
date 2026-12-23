# foliate-js, copied

The engine that reads an EPUB and lays a chapter out in pages. It has no releases and its interface may change at any time,
so a copy of three of its files lies here, with changes of ours.

| | |
|---|---|
| Source | https://github.com/johnfactotum/foliate-js |
| Commit | `78914aef4466eb960965702401634c2cb348e9b1` of 2026-05-01 |
| Licence | MIT, © 2022 John Factotum: `LICENSE` |

| File | What it is | May be imported by |
|---|---|---|
| `paginator.js` | lays out one chapter in pages | `engine.pages` |
| `epub.js` | reads what an EPUB says about itself, its contents and its chapters | `engine.epub` |
| `epubcfi.js` | addresses inside a book; `epub.js` needs it | `engine.epub` |
| `paginator.d.ts`, `epub.d.ts` | their types, written by us, only for what we call | comes with the import |
| `declared-names.test.ts` | asks the copy for every name in those types | — |
| `original/` | the three files as their author wrote them | nobody |
| `CHANGES.md` | our changes, each with its reason | — |
| `source.json` | the commit, and the id that Git gives to each file of the author | — |

`original/` with `CHANGES.md` is what we keep; the three files beside them are made from it by `pnpm copied:write`. Two tests
hold that (`scripts/copied-libraries/`): an original has the id of the author's file, and a file that the app uses is its
original with these changes and nothing else. Why the changes are needed, and how they were tried on a phone:
`docs/adr/002-how-a-page-of-a-book-is-shown.md`.

**Rules.** What is imported here stands under "libraries" in `structure.config.json`. The rules on size, TSDoc, dead files,
lint and format leave the `.js` files in this folder alone, and nothing else: what we write here is TypeScript or Markdown.

## To take a newer commit

1. Download the files of `source.json` at that commit into `original/`, and `LICENSE` beside this document.
2. Write the commit into `source.json` and into the table above, and for each file what `git hash-object <file>` prints.
   Compare the ids with those of the author's repository: `git ls-tree <commit>` there. Write both into
   `scripts/copied-libraries/library-files.test.ts` too, which holds what was decided, and commit, date and sizes into the
   row of `docs/STACK.md`. A new commit is a decision: add it to `docs/DECISIONS.md`.
3. `pnpm copied:write`. It names each change whose lines are no longer there: adapt it in `CHANGES.md`, or take it out when the
   author has repaired the fault himself.
4. Compare the types with what changed, then `pnpm licences:write`, `pnpm verify` and `pnpm e2e`.
