// How far the headphones are lifted off the head, in the scene (listening-pieces.ts) and in the boat (boat-listener.tsx).
//
// They move as a box around their drawing and never as a part of a drawing: a phone moves a box as a finished picture, and a part of a
// drawing it would draw anew in every frame (docs/DECISIONS.md, 2026-12-28). A box knows nothing of the units of what is drawn in it,
// so the way is told to it here.

/** Returns how high one unit of what a group holds is, in the units around the group. Meant for groups that stand upright. */
function heightIn(group: SVGGElement): number {
  const steps = group.transform.baseVal;
  let high = 1;
  for (let at = 0; at < steps.numberOfItems; at++) {
    high *= steps.getItem(at).matrix.d;
  }
  return high;
}

/**
 * Writes a way up for the box of the headphones, by its own height.
 *
 * @param units - How far it is in the units in which the headphones are drawn.
 * @param box - The box. Its drawing fills it, and the groups in it bring the headphones onto the head.
 */
export function liftBy(units: number, box: Element): string {
  const sheet = box.querySelector("svg")?.viewBox.baseVal.height ?? 0;
  if (sheet === 0) {
    return "0%";
  }
  const groups = [...box.querySelectorAll<SVGGElement>("g")];
  const unit = groups.reduce((high, group) => high * heightIn(group), 1);
  return `${((-100 * units * unit) / sheet).toFixed(3)}%`;
}
