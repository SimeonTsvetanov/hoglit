// The parts of a scene that move, found once after it is drawn. React draws the scene; what changes sixty times in a second is written
// past it, straight into the elements.

/** Marks an element as a part that moves. */
export const part = (name: string): { readonly "data-moves": string } => ({ "data-moves": name });

/** The parts by their names. */
export type Parts<Name extends string> = Readonly<Record<Name, SVGElement>>;

/**
 * Finds each part.
 *
 * @throws Error when one is missing: the scene and what moves it no longer fit together.
 */
export function findParts<Name extends string>(
  scene: SVGElement,
  names: readonly Name[],
): Parts<Name> {
  const found = names.map((name) => {
    const element = scene.querySelector<SVGElement>(`[data-moves="${name}"]`);
    if (element === null) {
      throw new Error(
        `The scene has no part "${name}". Mark it with part("${name}") where it is drawn.`,
      );
    }
    return [name, element] as const;
  });
  return Object.fromEntries(found) as Parts<Name>; // because every name was found
}

/** Shows or hides a part. */
export function show(element: SVGElement, isShown: boolean): void {
  if (isShown) element.removeAttribute("display");
  else element.setAttribute("display", "none");
}

/** Lists what stands in a group. */
export const childrenOf = (group: SVGElement): readonly SVGElement[] =>
  [...group.children] as SVGElement[]; // because a drawing holds nothing else
