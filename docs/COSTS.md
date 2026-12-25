# Costs

What Hoglit costs to build and run: paid, ahead, and optional. Every figure has the date it was read and where.
A figure marked "not confirmed" is checked at its source before any money is spent. Purchases are made by Moni.

## Paid

| What | Amount | When | Until |
|---|---|---|---|
| Domain `hoglit.com`, three years, Cloudflare Registrar | 33.51 USD | 2026-12-22 | 2029-12-22, then about 11.17 USD a year |

## While building: nothing

| What | Why it is free | Limit to watch | Read on |
|---|---|---|---|
| Tools and packages | open source | licences: `docs/LICENCES.md` | 2026-12-22 |
| Cloudflare: website, web app, server, mail forwarding | Workers Free plan | 100,000 requests a day; D1: 5 GB, 5 million rows read and 100,000 written a day | 2026-12-22, Cloudflare pricing pages |
| GitHub Actions in a private repository | the Free plan includes 12 USD of computing a month, about 2,000 minutes on Linux at 0.006 USD | about 40 minutes a commit, "The minutes of GitHub" below. The plan of the account is not checked | 2026-12-22, github/docs: "GitHub Actions billing", "Actions runner pricing" |
| GitHub Actions in a public repository, as this one is since 2026-12-25 | free on the standard machines, without a limit of minutes | none of the included amount | 2026-12-25, github/docs: "GitHub Actions billing" |
| AI voices and gamebooks | the reader uses an own key (BYOAI) | none for us | decision F2 |

### The minutes of GitHub

GitHub rounds each job up to a full minute. "Before" was read on GitHub on 2026-12-23: 69 runs in 19 hours used 447
minutes, more than a fifth of a month. "Now" was read there on the same evening, on the first run with three browsers. Only
the line about `main` is still expected and not seen.

| Job, for one commit | Before | Now |
|---|---|---|
| `verify`, now with licences and audit | 165 to 171 s: 3 minutes | 188 s: 4 |
| `dependencies` | 12 to 14 s: 1 | a step of `verify` |
| `scaffold`, with every recipe | 321 to 419 s: 6 to 7 | 295 s: 5, because the long check at its end runs once and not twice |
| `browser` | 386 to 409 s, Chromium alone: 7 | 708 s with Firefox and WebKit: 12, although two tests run at a time |
| all of it again, when `main` moves to the commit | 17 to 18 | 1, because `main` asks whether the commit has passed. Only when `main` is moved forward to that commit; one that the merge button of GitHub makes costs all of it again |
| Publish | 46 s: 1 | 1 |
| **Together** | **35 to 37, 0.21 to 0.22 USD** | **23, 0.14 USD** |

Read on GitHub on 2026-12-24, a day later: the second look, the tests of the files and those of the first screens make
`browser` 1,275 s: 22 minutes, and `verify` 258 s: 5. So a commit costs about 34 minutes, 0.20 USD, and 2,000 minutes
are enough for 58 commits.

Read there at noon of the same day, with the pages of a book: `browser` was stopped by its limit of 30 minutes, in the
middle of WebKit. Chromium took 13 of them, Firefox 8, and WebKit had 8 for half of its tests, five of these for the
screen matrix alone. So the job runs in two halves now, Chromium in one and the two others in the other, and these see
about half as many screens as before (`tests/e2e/README.md`, "The screen matrix"). Expected, and not yet read: 15 and 17
minutes, together 32, and 40 or 41 for a commit, 0.24 USD. Then 2,000 minutes are enough for 49 commits.

Since that evening a commit runs only `verify` and Chromium, which is about 5 and 2 × 8 minutes, so some 21 instead of 40;
Firefox, WebKit and the recipes run once a night, about 24 minutes for a night after a change. Expected, and not yet read.

On the evening before, 2,000 minutes were enough for 86 commits a month instead of 55, without the nights. A push that repairs a red run
costs nearly as much again. So several finished tasks go up with one push. `browser` grows with every screen and look, and
fastest in WebKit: `tests/e2e/README.md`, "The screen matrix".

Each night adds one minute when `main` did not change, and else about three more with today's one module that can be
switched off, estimated on 2026-12-23: 30 to 120 minutes a month, 0.18 to 0.72 USD. Each further such module may add one
to two minutes a changed night; with twenty of them a month could take half of the free minutes or more. What to do
then: `docs/STACK.md`, "The removal test".

## Ahead

| When | What | Amount | Standing |
|---|---|---|---|
| Before the Android listing | Google Play developer account | 25 USD, once | read 2026-12-22 on Google's help page; needed only if Moni has none |
| With every sale on Google Play | Google's share | from 2026-06-30 in the EEA: 10 % service fee on the first 1 million USD a year, plus 5 % when Google's billing is used; about 1.50 EUR of 9.99 EUR | the rate for a one-time purchase is not confirmed |
| If the free limits are passed | Workers Paid plan | from 5 USD a month | read 2026-12-22; 1,000 readers take 87.9 MB of the 5 GB (decision P12) |
| If a red check must block merging | GitHub Pro, for rulesets in a private repository | not read | `docs/STACK.md`, "The rule on `main`" |
| For iPhone | Apple Developer Program | 99 USD a year | from secondary sources, not confirmed on Apple's page |
| For iPhone | building on macOS machines, or a Mac | per minute, not read | not confirmed |
| With every sale on the App Store | Apple's share | 15 % in the Small Business Program | read 2026-12-22 on Apple's page |

## Optional

| What | Amount | Standing |
|---|---|---|
| Domain `hoglit.app` | 8.20 USD the first year, then 14.20 USD | read 2026-12-22 at the registrar |
| Registering the trade mark | not read | — |
| A lawyer for the privacy policy and terms (SPEC §8) | not read | — |

Not looked at: taxes and VAT on sales. That is a question for an accountant.
