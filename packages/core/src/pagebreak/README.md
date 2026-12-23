# core.pagebreak

## What it is for
Says where a page has to begin although the browser would not begin one there. Without a wish and without a rule there is
no such place: the browser fills one page after the other. It answers with an offset and never sees the page or the text;
measuring, and setting the break, is the work of `engine.pages`.

## Its door
`@app/core/pagebreak`, which is `index.ts`. `corePagebreak`: the manifest.
- `breakToStartHere`: "start here", asked before a chapter, or a piece of a long chapter, is laid out (`TextToLayOut`). A page
  then begins with exactly that character, and only the page before it gets shorter.
- `breakByRule`: asks a `PageEndRule` about one page as the browser has filled it (`FullPage`, made of `PageRow`s). The rule
  gives way where the page would be less than a third full.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
None.

## Switches
None: a rule of the core is always there.

## How to extend it
**A rule for the end of a page** is a function of the type `PageEndRule`, made with the text it needs. No answer of it makes
a page empty or loses text. It gets a file here and a line in `index.ts`; one that knows sentences
also needs `core.text`, in `module.ts` and in the module plan. `keepSentencesWhole` in `breaks.test.ts` is a small one. The
engine asks from the first page on, only about pages that ended because they were full, and lays out again after each break.

What it cannot see, and the engine has to:
- **The pages behind a break of a rule:** the lines that move on can leave a later page nearly empty, such as the last one.
  Only the new layout shows it; the engine then takes the break back.
- **Two pages side by side:** a break brings the sentence to the top of a page, perhaps of the right one. If it has to be
  the left one, the engine sets one more break.
- **A picture and the text behind it** have one offset. The break goes between them: the page begins with the text. But
  `breakByRule` counts both as moving on, so behind a large picture it may give way without need. "Start here" at the first
  letter behind a picture that opens the text gives no break.

## How to remove it
It cannot be removed while a book is read: `engine.pages` needs it to come back to the same sentence.
