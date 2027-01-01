# feature.reminder

## What it is for
Reminds the reader of the book once a day on an Android phone, in the voice of the hedgehog: every day for a week, then once a week,
and after four weeks without the app no more. Never while the goal of the day is reached, a book is open or something plays.

## Its door
`app/src/features/reminder/index.ts`.
- `featureReminder`: the manifest.

## Hears and sends
Hears `session.ended`, and plans anew. It also does so at the start, after another language and whenever the app comes or goes.

## Data it owns
The kind `reminder` of `core.companion`, written only when the reader chooses something. Without it the reminder is on, at 20:00. That
the phone has asked once whether it may show notifications, the phone itself remembers.

## Switches
Free. Switch: release. When it is off, the reader notices: No reminder. A browser cannot remind (`platform.reminder`), so the section
in Settings is not there.

## How to extend it
**Another line of the hedgehog:** its text in both files of `messages/`, and its key in `LINES` of `write-plan.ts`.
**Other days:** `plan-days.ts`, which only calculates. At most one a day, and an end: `docs/SPEC.md`, AC-39.

Files: `follow-reminder.ts` when to plan and to ask, `write-plan.ts` the plan with its words, `reminder-choice.ts` what the reader chose,
`plan-anew.ts` the way there for whoever changes something, `use-reminder.ts` and `ui/` the section.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`, its slot `app.reminder` with `app/src/android-reminder.ts`, and then
`platform.reminder`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
