// Lets the screen that is drawn hear that somebody has read. A file of its own: every reader loads it after a session, and only
// who looks at the numbers loads the rest.

/** What reads the records anew for each screen that is drawn now. */
const drawn = new Set<() => Promise<void>>();

/** Calls `reload` after each change, for as long as the screen is drawn. Returns the function that ends it. */
export function followReading(reload: () => Promise<void>): () => void {
  drawn.add(reload);
  return () => {
    drawn.delete(reload);
  };
}

/** Lets the screen that is drawn read anew. */
export async function readAnew(): Promise<void> {
  await Promise.all([...drawn].map((reload) => reload()));
}
