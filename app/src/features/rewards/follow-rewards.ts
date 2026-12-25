// Lets what shows rewards hear of a new one. A file of its own: the shelf needs it, and nothing else of this module.

const followers = new Set<() => Promise<void>>();

/** Calls `reload` after each change, for as long as something is drawn. Returns the function that ends it. */
export function followRewards(reload: () => Promise<void>): () => void {
  followers.add(reload);
  return () => {
    followers.delete(reload);
  };
}

/** Lets all that is drawn read anew. */
export async function tellOfRewards(): Promise<void> {
  await Promise.all([...followers].map((reload) => reload()));
}
