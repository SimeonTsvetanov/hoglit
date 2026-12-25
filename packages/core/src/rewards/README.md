# core.rewards

## What it is for
The 100 rewards and the seal of every year: what each is earned for and how far the reader is. Only honest reading counts, and
every number is worked out from what was recorded. It does not store, draw or name a reward: `feature.rewards` does.

## Its door
`@app/core/rewards`, which is `index.ts`. `coreRewards`: the manifest.
- `REWARDS`: the list, a row for each with its permanent code, its group, what it counts and its goal. `REWARD_GROUPS`: the groups in the
  order of the cabinet. `Reward`, `RewardCode`, `RewardGroup`: their types.
- `achievementsOf(records)`: the 25 numbers that rewards count, from all stored records. `finishedBooks(records)`: one of them alone, the books really read to their end. `Achievement`, `Achievements`: their types.
- `earnedDays(records)`: the day on which each reward was earned.
- `progressOf(achievements)`: each reward with how far it is (`RewardProgress`). `earnedBy`: the codes that are done.
  `nextRewards(achievements, has, most)`: the closest ones, one of each kind.
- `yearSealsOf(records)`: a `YearSeal` for each year. `SEAL_DAYS`: the days with a book for each `SealMetal`.
- `REWARD`: the kind of record that keeps an `EarnedReward`.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kind `reward`, one record for each that was earned, for ever
([every field, and why](../../../../docs/adr/001-what-a-reader-keeps.md)). It has no day: that is in the fact `reward.earned`.

## Switches
None: a rule of the core is always there.

## How to extend it
- **A reward:** a row in `list.ts`. TypeScript then asks `feature.rewards` for its name, and a test for its emblem.
- **Something new to count:** a number in `achievements.ts`; `feature.rewards` then has to say it in a sentence.
- **Never** rename a code, use one again or raise a goal: the rewards lie on the devices of readers.
- **What honest means** (`honest-time.ts`): pages count when they are turned or their words read, sound while it plays. A book
  left open earns nothing. No reward asks for more than five hours on a day.

## How to remove it
With `feature.rewards`, which shows the rewards. The kind `reward` and its storage step stay: they are on the devices of readers.
