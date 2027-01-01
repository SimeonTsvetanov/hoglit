# platform.reminder

## What it is for
Lets the phone show a notification at planned moments, also while the app is closed, and asks whether it may. The words are finished
when they come here; when and of what the reader is reminded is the work of `feature.reminder`. Nothing leaves the device.

## Its door
`@app/platform/reminder`: `reminderPort` and `ReminderPort`, whose `remind` (`Reminders`) is missing in a browser; `Reminder`, one of the
plan; `ReminderLeave`, whether the app may; the manifest `platformReminder`.
The bodies: `createAndroidReminder` with `ReminderBridge` from `./reminder/android`, `createNoReminder` from `./reminder/web`.
For tests: `REMINDER_KIT` with `ReminderBench` from `./reminder/kit`, `createMadeUpPhone` from `./reminder/made-up`.

## Hears and sends
Nothing. A tap on the reminder opens the app at the book, as the button of the widget does (`app/src/android-return.ts`).

## Data it owns
None here. Kotlin keeps the plan in a file of the app, `reminder/ReminderPlan.kt`, because nobody can ask the page while it is closed.

## Switches
Switch: none. Without a plan nobody is reminded.

## How to extend it
**A new body:** a file beside `web.ts` that returns a `ReminderPort`, its entry `./reminder/<body>` in `package.json`, and its line in
a composition root only. Its test runs the kit; `android.test.ts` is one.

## How to remove it
Delete this folder, its doors `./reminder…` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, its port in
`app/src/start-app.ts` and the roots, and `android/app/src/main/java/com/hoglit/app/reminder/` with its lines in the manifest.
