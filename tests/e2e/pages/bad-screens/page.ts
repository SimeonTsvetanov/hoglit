// Shows the bad screen that the address names, and does what some of them do wrong. The other faults are in index.html
// and style.css.

/** Gives a screen without a heading the usual one, so that index.html need not repeat it. */
function addHeading(screen: HTMLElement): void {
  if (screen.querySelector("h1") !== null) return;
  const heading = document.createElement("h1");
  heading.textContent = "Shelf";
  heading.tabIndex = -1;
  screen.prepend(heading);
}

/** Takes the screen away together with the focus in it, and gives that to nothing else. */
function vanishOnEscape(screen: HTMLElement): void {
  screen.addEventListener("keydown", (event) => {
    if (event.key === "Escape") screen.remove();
  });
}

/** What a screen does when it opens, by its name. */
const DEEDS: Readonly<Record<string, (screen: HTMLElement) => void>> = {
  // Slower than the display and without drawing anything: a check has to find the least of loops.
  "main.frame-loop": () => {
    setInterval(() => {
      requestAnimationFrame(() => undefined);
    }, 60);
  },
  "main.moved-by-timer": (screen) => {
    let place = 0;
    setInterval(() => {
      place = (place + 1) % 50;
      screen
        .querySelector<HTMLElement>(".moved")
        ?.style.setProperty("translate", `${String(place)}px`);
    }, 60);
  },
  "main.trap": (trap) => {
    trap.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      trap.querySelector("button")?.focus();
    });
  },
  "main.gone-without-close": vanishOnEscape,
  "main.focus-lost-on-close": vanishOnEscape,
};

const name = location.hash.slice(1);
const screen = [...document.querySelectorAll("section")].find(
  ({ dataset }) => dataset["screen"] === name,
);
if (screen !== undefined) {
  screen.hidden = false;
  addHeading(screen);
  screen.querySelector("h1")?.focus();
  DEEDS[name]?.(screen);
}
