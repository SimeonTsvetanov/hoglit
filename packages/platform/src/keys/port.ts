// The keys that turn a page, whatever device they belong to.
import { definePort, type Port, type TurnWay } from "@app/core/contracts";

/** Hears which way a key wants to turn. */
export type TurnKey = (way: TurnWay) => void;

/**
 * Tells of the keys that turn a page. Every body keeps the promises of the kit, `test/kit.ts`.
 *
 * @example
 * // While the page of a book is in front, and nothing lies over it:
 * useEffect(() => context.bodyOf(keysPort).listen(turn), [context]);
 */
export interface KeysPort {
  /**
   * Calls back once for each press; a key that is held turns once. The keys belong to the pages only while somebody listens:
   * after that the volume keys change the volume again, and Space scrolls.
   *
   * @returns The function that ends it.
   */
  readonly listen: (onTurn: TurnKey) => () => void;
}

/** Stands for the keys: a composition root binds a body to it. */
export const keysPort: Port<KeysPort> = definePort("platform.keys");
