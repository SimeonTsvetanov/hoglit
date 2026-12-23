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
| GitHub Actions in a private repository | the Free plan includes 12 USD of computing a month, about 2,000 minutes on Linux at 0.006 USD | one run is four jobs: `verify`, `dependencies`, `browser` and `scaffold`. GitHub rounds each job up to a full minute. `scaffold`, which also runs every recipe, takes 3 to 4 minutes, `browser` 4 to 5 and the others 1 to 2. So a run uses 9 to 13 minutes, 0.054 to 0.078 USD: 150 to 220 runs a month. The minutes are estimated from our own machine, to be read again after the first run on GitHub. Each night adds one minute when `main` did not change, and else about three more with today's one module that can be switched off, estimated and not measured on GitHub: 30 to 120 minutes a month, 0.18 to 0.72 USD. Each further such module may add one to two minutes a changed night; with twenty of them a month could take half of the free minutes or more. What to do then: `docs/STACK.md`, "The removal test". Each commit on `main` also publishes the app: one to two more minutes, estimated. The plan of the account is not checked | 2026-12-22, github/docs: "GitHub Actions billing", "Actions runner pricing"; the nights: 2026-12-23 |
| AI voices and gamebooks | the reader uses an own key (BYOAI) | none for us | decision F2 |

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
