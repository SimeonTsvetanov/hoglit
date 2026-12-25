// Lets every hedgehog that is drawn hear of a change. A file of its own: whoever keeps something needs it, and nothing else of the
// store, which knows all that was read. The first run keeps the name without loading that.

/** How each hedgehog that is drawn now reads anew: on the shelf, on its own screen, or none. */
const drawn = new Set<() => Promise<void>>();

/** Calls `reload` after each change for as long as a hedgehog is drawn. Returns the function that ends it. */
export function followChanges(reload: () => Promise<void>): () => void {
  drawn.add(reload);
  return () => {
    drawn.delete(reload);
  };
}

/** Lets every hedgehog that is drawn read anew. */
export async function tellCompanions(): Promise<void> {
  await Promise.all([...drawn].map((reload) => reload()));
}
