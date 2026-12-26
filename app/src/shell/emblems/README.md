# shell.emblems

## What it is for
The emblem and the name of every reward. The cabinet shows them, and the room of the hedgehog, where the reader hangs them up.
Features never know each other, so what both need lies here.

## Its door
`app/src/shell/emblems/index.ts`.
- `drawingOfEmblem`: the address of an emblem, for `use` in a drawing. The name of each is an `EmblemCode`.
- `useRewardName`: what a reward is called, for a screen that has waited for `useRewardNamesState`. `useRewardNameWhenThere`: the
  same for one that does not wait.
- `useSayHowEarned`: what a reward was given for, in a sentence, after `useRewardNamesState` too. `HOW_EARNED`: how the goal is written
  into it, a `HowEarned` for each thing that is counted.
- `carryReward`, `useCarriedReward`: a reward on its way from the cabinet into the room.
- `shellEmblems`: the manifest.

## Hears and sends
Nothing.

## Data it owns
None. What was earned is kept by `feature.rewards`, and where it hangs by `feature.companion`.

## Switches
None: without its screens nobody loads it.

## How to extend it
**A new reward:** its row in `core.rewards`, a symbol `reward-<code>` of 64 by 64 in `emblems.svg`, and its name
under its code in both files of `names/`. **Something new to count:** its sentence in `how-earned.ts` and in `names/`: a time, a number,
or something that happens once. A test names what is missing. All of it loads with the cabinet: the part "rewards" in
`app/build/feature-parts.ts`.

## How to remove it
Together with `feature.rewards`, and with the rewards in the room: `thing-codes.ts` of `feature.companion`.
