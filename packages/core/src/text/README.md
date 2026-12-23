# core.text

## What it is for
Cuts a paragraph of plain text into sentences and counts characters and words. English and Bulgarian get the same answer
in every browser. In other scripts only the count of characters is sure: which signs are letters or stops depends on the
Unicode version of the browser. Hyphenation points join with W1-37, finding the charset of a Cyrillic file in wave 5.

## Its door
`@app/core/text`, which is `index.ts`. `coreText`: the manifest.
- `splitSentences`: the sentences of one heading or paragraph; joined they are the text again.
- `countCharacters`, `countWords`: how long a text is, for an `Outline`. `COUNTING_RULE`: the version of the rule.
- `countedText`: the text without what does not count. `offsetAfter`: from a stored number to an offset on the page.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
None. But `COUNTING_RULE` stands in every stored place and outline: a change of which characters count needs a new number.

## Switches
None: a rule of the core is always there.

## How to extend it
- **An abbreviation** is a word in a line of `abbreviations.ts`, **a language** one more entry there. Each word needs an
  example in `abbreviations.test.ts`; the test names those without one.
- **The rule** stands in words in [samples/README.md](../../../../samples/README.md). Its errors in the three marked
  texts, 2026-12-23, Node 22.23.5 and 24.24.0 alike; `sentences.test.ts` names each and fails when one changes:

| Text | Sentences | Missed ends | False ends | Per 1,000: missed, false |
|---|---|---|---|---|
| `magi-marked`, English | 152 | 1 | 1 | 7, 7 |
| `museum-letter`, English | 55 | 0 | 1 | 0, 18 |
| `chestnut-yard-2`, Bulgarian | 52 | 0 | 0 | 0, 0 |

The rule was made with these texts at hand, so expect more in others. Known: it finds no end behind a last letter ("modest
D.") or before a footnote ("cold.[1] He"), and a false one between "!", "г." or "т. е." and a name and between the number
of a heading and its text ("Глава 1. В музея"). **How fast:** 233,000 characters in 10 to 25 ms.

## How to remove it
It cannot be removed while a book is read: places, pages and the format engines need it.
