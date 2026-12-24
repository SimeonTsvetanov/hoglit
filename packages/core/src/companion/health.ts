// How well the hedgehog is. Reading makes it well, days without a book make it tired. It never dies and is never ill: at the
// lowest it sleeps, and the first minutes of the next day wake it. Nothing of this touches the level, which never falls.

/** As well as it can be. */
export const FULL_HEALTH = 100;
/** Here it sleeps. It gets no lower, however long the reader stays away. */
export const LOWEST_HEALTH = 20;

/** So much a minute with a book gives back. Twenty minutes make a sleeping hedgehog quite well again. */
const HEALTH_PER_MINUTE = 4;
/** So much goes with each day without a book. After a weekend it is still lively, and after a week it sleeps. */
const HEALTH_PER_EMPTY_DAY = 15;

/**
 * Returns the health, from {@link LOWEST_HEALTH} to {@link FULL_HEALTH}.
 *
 * @param minutesByDay - The whole active minutes of each day, from the first day with a book to today, and 0 for a day without
 * one. The last is today: it is not over yet, so it can give and takes nothing. Empty before the first book: then all is well.
 *
 * @example
 * healthOf([30, 0, 0, 0]); // 70: two days without a book have ended, and today can still have one
 */
export function healthOf(minutesByDay: readonly number[]): number {
  return minutesByDay.reduce((health, minutes, index) => {
    const isOver = index < minutesByDay.length - 1;
    if (minutes === 0) {
      return isOver ? Math.max(LOWEST_HEALTH, health - HEALTH_PER_EMPTY_DAY) : health;
    }
    return Math.min(FULL_HEALTH, health + minutes * HEALTH_PER_MINUTE);
  }, FULL_HEALTH);
}

/** Returns how many minutes with a book make it quite well again. 0 when it is. */
export function minutesToFullHealth(health: number): number {
  return Math.ceil((FULL_HEALTH - health) / HEALTH_PER_MINUTE);
}
