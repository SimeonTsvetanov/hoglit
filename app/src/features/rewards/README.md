# feature.rewards

## What it is for
The cabinet with the 100 rewards and the seals of the years. It gives what was earned, shows what is close, and tells of
something new by one quiet note on the shelf, never over a page that somebody reads. What earns a reward decides `core.rewards`.

## Its door
`app/src/features/rewards/index.ts`: `featureRewards`, the manifest. The shell finds the slots there: `main.rewards` with its row
in the menu, `sheet.reward` for one reward from near, and `shelf.news`. The gift box in the room leads to the cabinet too.

## Hears and sends
Hears `session.ended`: looks through all that was read and gives what is new (`keep-earned.ts`). Opening the cabinet does the same.
Sends `reward.earned` once for each, after it was stored; `shell.recorder` keeps the day of it as a fact.

## Data it owns
The records of the kind `reward` of `core.rewards`: that a reward was earned, and whether the reader has seen it. Nothing takes one
away again, also not "Delete my reading history": then only the days are gone.

## Switches
Free. Switch: release. When it is off, the reader notices: no rewards; the hedgehog still grows.

## How to extend it
- **A reward:** its row in `core.rewards`, its name and its emblem in `shell.emblems`. A test names what is missing.
- **Into the room:** the sheet of an earned reward hands it to the room (`carryReward`), where it can be hung up.
- **Something new to count:** its sentence in `how-earned.ts`. Three forms: a time, a number, or something that happens once.
- **Gentle rules:** nothing is lost by a day without a book, no reward asks for days in a row except a whole week or month, and none is
  shown as missed. What is not earned yet is a grey shape with its name.
- The cabinet and the emblems are loaded when it is first opened: the part "rewards" in `app/vite.config.ts`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
