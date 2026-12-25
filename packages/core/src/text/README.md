# core.text

## What it is for
Cuts a paragraph of plain text into sentences and counts characters and words. English and Bulgarian get the same answer
in every browser. In other scripts only the count of characters is sure: which signs are letters or stops depends on the
Unicode version of the browser. It tells a Bulgarian text by its letters. The charset of a Cyrillic file joins in wave 5.

## Its door
`@app/core/text`, which is `index.ts`. `coreText`: the manifest.
- `splitSentences`: the sentences of one heading or paragraph; joined they are the text again.
- `countCharacters`, `countWords`: how long a text is, for an `Outline`. `COUNTING_RULE`: the version of the rule.
- `isBulgarianText`, `isWrongTag`, `isBulgarianTag`: the rule stands in `language.ts`; it says nothing below 200 letters.
- `countedText`: the text without what does not count. `offsetAfter`: from a stored number to an offset on the page.
- `foldText`: a text as it is compared: without case, accents and signs. `prepareTextSearch`: finds words in a long text, `canSearchFor`: whether they are enough for it.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
`COUNTING_RULE` stands in every stored place and outline: a change of which characters count needs a new number.

## Switches
None.

## How to extend it
- **An abbreviation** is a word in a line of `abbreviations.ts`, **a language** one more entry there, each with a test.
- **The rule** stands in words in [samples/README.md](../../../../samples/README.md). Its errors in the three marked
  texts, 2026-12-23, in Node 22 and 24; `sentences.test.ts` names each:

| Text | Sentences | Missed ends | False ends | Per 1,000: missed, false |
|---|---|---|---|---|
| `magi-marked`, English | 152 | 1 | 1 | 7, 7 |
| `museum-letter`, English | 55 | 0 | 1 | 0, 18 |
| `chestnut-yard-2`, Bulgarian | 52 | 0 | 0 | 0, 0 |

Expect more in others. Known: it finds no end behind a last letter ("modest D.") or before a footnote ("cold.[1] He"), and a
false one between "!", "г." or "т. е." and a name, and in "Глава 1. В музея". **How fast:** 233,000 characters in 10 to 25 ms.

## How to remove it
It cannot be removed while a book is read: places, pages and the format engines need it.
