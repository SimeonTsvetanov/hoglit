# The profile of a signed-in reader: what is allowed, and why

Written on 2026-12-26 from two pieces of research: the laws in force, and the policies of 18 similar apps (8 read in full, 10 seen as
search extracts). It is work of engineers with sources, not legal advice, and no lawyer has read it. The law pages were seen as search
extracts, so quote none of them from here. The owner decided to go on without a lawyer on these terms.

## The rules

| Question | What we do | Why it is safe |
|---|---|---|
| Basis | Contract for the profile, legitimate interest for security | A contract cannot carry sensitive data (GDPR Art. 9), so the server gets none: no title and no fingerprint of a file; nothing is used for statistics of ours |
| Titles | Never on the server, since 0.45 (2026-12-27): books stay on the device where they are, and no switch asks. The server gets a random number for a book, never the title or the fingerprint of the file; what a version before it has left there is deleted at the next exchange | The Court reads Art. 9 broadly ([C-21/23](https://dpcuria.eu/case?reference=C-21%2F23)); whoever has the same file could find the title from its fingerprint |
| Age | 16 for signing in, asked as a yes or no that is not kept; 13 for the app | 16 is the highest limit of any EU country (Art. 8) |
| Trial | Up to 100 adults whom the owner knows, invited one by one with a code (`INVITE_CODE`) | The household exemption does not cover the test of a public product |
| Countries | Sign-in opens in the EU and EEA first | The UK wants a representative there; several US states want an age signal from the store |
| Unused | A profile goes after 730 days, `UNUSED_PROFILE_DAYS` | A period in numbers, not "as long as necessary" |
| Paid Pro | Not sold before the seller has an address that may be public, and an accountant has answered | The address of the seller is owed in every case ([C-649/17](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62017CJ0649)) |

## Before the first tester signs in

- [x] Random numbers for books (2026-12-26); the list of books never leaves the device (2026-12-27)
- [x] The question about the age (2026-12-26; a yes or no since 2026-12-27)
- [ ] "My data" and "Delete my profile" in the app, tried by the owner; a page on the web that deletes too
- [x] "Delete my reading history" reaches the server (2026-12-26)
- [x] The privacy page in both languages, and short terms: `/terms/`, `/delete-profile/` (2026-12-26)
- [ ] The processing terms of Cloudflare saved with their date; database in the EU and logs off, looked at after the deployment
- [ ] The assessment below, dated by the owner

## Impact assessment (GDPR Art. 35)

- **What:** an optional profile in a reading app, for up to 100 adults now and readers from 16 later.
- **Kept:** times of reading with a random number for the book, rewards, daily goal, the hedgehog. Never: titles, authors, fingerprints, files, covers, text, notes, name, e-mail.
- **Needed for:** the same reading and the same hedgehog on several devices. The app works fully without it.
- **Where:** Cloudflare, database in the EU, logs off. A request can be handled elsewhere, under the standard clauses.

| Risk | What stands against it | What is left (likely / harm) |
|---|---|---|
| The list of books tells of beliefs, health or sexuality | It never goes to the server | very low / medium |
| Times and time zone show habits | No name and no internet address beside them | low / low |
| The database leaks | Scrambled accounts and sessions, no names | low / medium |
| `ACCOUNT_KEY` leaks or is lost | A secret of the Worker, one copy that is not online | low / medium |
| One account fills the database, or uses up what it may write in a day | At most 200 records in a request and 5,000 in a day, 8 KB for each, 50 MB in all | low / low |
| A phone is lost, or its key is copied | "Sign out on all devices"; a sign-in ends after 180 days without use and after a year in any case | low / medium |
| A child signs in | 16, a neutral question, deletion on request | medium / low |
| A database that is set back brings a deleted profile back | `deleted_reader`, 30 days, and the steps in `docs/STACK.md`, "The server" | low / low |

**Result:** no high risk is left. Looked at again before opening to everybody, before Pro, before another country, and once a year.

## When something goes wrong

Data of readers that somebody else has seen, lost or changed: stop the Worker, write down what happened and when, and tell the
[Bulgarian commission](https://www.cpdp.bg/en/) within 72 hours of knowing it. Readers are told in the app: we have no address of theirs.
