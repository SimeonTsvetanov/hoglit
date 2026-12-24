// The first script of the page, in a file of its own: app/build/load-again.ts puts it before all others.
//
// A page that opens in the very moment in which a new version takes over (app/service-worker) can come from the old version
// and then ask for scripts and styles that nobody has any more. It would stay empty. Loaded again, it is the new version.

/** Loads the page again when a service worker is there to give all files of one version. */
async function loadAgain(): Promise<void> {
  // Without a worker, on a first visit, the connection is at fault, and the start note in the page says so.
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (registration?.active != null) location.reload();
}

/** Once is enough: were a file missing after that too, the page would load for ever. */
const isSecondTry = performance
  .getEntriesByType("navigation")
  .some((entry) => (entry as PerformanceNavigationTiming).type === "reload"); // because entries of this name are of this type

/** Whether the app is drawn. A style that is missing later belongs to one part, and that part tells the reader itself. */
const isAppDrawn = (): boolean => document.querySelector(".layers") !== null;

addEventListener(
  "error",
  ({ target }) => {
    const isFileOfApp = target instanceof Element && target.matches("script, [rel=stylesheet]");
    if (isFileOfApp && !isSecondTry && !isAppDrawn()) void loadAgain();
  },
  true, // a file that did not come tells only its own element, and this is how the window hears of it
);
