// The app from its beginning, for after records were brought in that its screens have read already.

/** Starts the app again with its first screen. Without the part behind the "#" the browser loads the page and does not only move on it. */
export function startAnew(): void {
  location.replace(location.pathname + location.search);
}
