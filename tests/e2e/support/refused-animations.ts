// Asks Chromium which animations it would not run on the compositor. Such an animation runs on the main thread, with style and
// paint in every frame, and stutters as soon as that thread has something else to do (docs/DECISIONS.md, 2026-12-28).
import type { Page } from "@playwright/test";

/**
 * Why Chromium refused, by the bit of `compositeFailed` (`FailureReason` in its `compositor_animations.h`). Only what a scene can
 * do something about: an element that is not drawn yet, or an animation that changes nothing, is refused too and costs nothing.
 * A property that only the main thread can animate (a width, an outline) is refused as well, and is a choice of its scene.
 */
const REASONS: Readonly<Record<number, string>> = {
  6: "another animation of the same property is on this element",
  10: "the target is an SVG element, which a phone cannot move this way",
  19: "translate, rotate or scale on an SVG element",
};

/** What Chromium writes about one animation into the trace `blink.animations`. */
interface Told {
  readonly name: string;
  readonly ph: string;
  readonly ts: number;
  readonly id?: string;
  readonly id2?: { readonly local?: string };
  readonly args?: {
    readonly data?: {
      readonly nodeName?: string;
      readonly displayName?: string;
      readonly compositeFailed?: number;
    };
  };
}

/** One animation, put together from everything that was told about it. */
interface Seen {
  node: string;
  name: string;
  failed: number;
}

/** Puts the events of each animation together, in the order in which they happened. */
function gather(events: readonly Told[]): readonly Seen[] {
  const all: Seen[] = [];
  const open = new Map<string, Seen>();
  const told = events.filter(({ name, args }) => name === "Animation" && args?.data !== undefined);
  for (const { ph, id, id2, args } of told.toSorted((one, other) => one.ts - other.ts)) {
    const key = id2?.local ?? id ?? "";
    let seen = ph === "b" ? undefined : open.get(key);
    if (seen === undefined) {
      seen = { node: "?", name: "script", failed: 0 };
      open.set(key, seen);
      all.push(seen);
    }
    const data = args?.data ?? {};
    seen.node = data.nodeName ?? seen.node;
    // A script gives its animation no name, and Chromium then tells an empty one.
    if (data.displayName !== undefined && data.displayName !== "") seen.name = data.displayName;
    seen.failed |= data.compositeFailed ?? 0;
  }
  return all;
}

/** Says it in one line, or nothing when the animation ran on the compositor or was refused for a reason that costs nothing. */
function lineOf({ node, name, failed }: Seen, accepted: readonly string[]): string[] {
  if (accepted.some((part) => node.includes(part))) return [];
  const reasons = Object.entries(REASONS)
    .filter(([bit]) => (failed & (1 << Number(bit))) !== 0)
    .map(([, reason]) => reason);
  return reasons.length === 0 ? [] : [`${node} · ${name} · ${reasons.join("; ")}`];
}

/**
 * Begins to watch the animations of a page. Chromium refuses the same things as on a phone only when the whole browser draws
 * with more than one device pixel for one of CSS, as the project `smooth` starts it: a scale that is set for a page alone
 * does not count for it.
 *
 * @param accepted - Parts of the names of elements that may move on the main thread, each with its reason where the list is kept.
 * @returns The function that ends the watch and says which animations were refused, each once: the element, the name of the
 * animation (`script` for one that a script made) and why. It says nothing about a page that is closed by then.
 * @example
 * const refused = await watchAnimations(page);
 * await hero(page).click();
 * expect(await refused()).toEqual([]);
 */
export async function watchAnimations(
  page: Page,
  accepted: readonly string[] = [],
): Promise<() => Promise<readonly string[]>> {
  const chromium = await page.context().newCDPSession(page);
  const events: Told[] = [];
  chromium.on("Tracing.dataCollected", ({ value }) => {
    // Because the protocol only says "objects": these are the events of the one category asked for below.
    events.push(...(value as unknown as readonly Told[]));
  });
  await chromium.send("Tracing.start", {
    transferMode: "ReportEvents",
    traceConfig: { includedCategories: ["blink.animations"] },
  });
  return async () => {
    if (page.isClosed()) return [];
    const isOver = new Promise((resolve) => chromium.once("Tracing.tracingComplete", resolve));
    await chromium.send("Tracing.end");
    await isOver;
    await chromium.detach();
    return [...new Set(gather(events).flatMap((seen) => lineOf(seen, accepted)))].toSorted();
  };
}
