// Opens the sound screen as a reader could leave it: the heading has the focus, and a row is pushed a little.

/** Where an arrow key goes from a radio button: to the next one or to the one before. */
const STEPS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Makes a group of buttons one Tab stop in which the arrow keys choose, as WAI-ARIA describes a radio group. */
function chooseWithArrows(radios: readonly HTMLElement[]): void {
  for (const [index, radio] of radios.entries()) {
    radio.addEventListener("keydown", ({ key }) => {
      const step = STEPS[key];
      if (step === undefined) return;
      const chosen = radios.at((index + step) % radios.length);
      for (const one of radios) {
        one.tabIndex = one === chosen ? 0 : -1;
        one.ariaChecked = String(one === chosen);
      }
      chosen?.focus();
    });
  }
}

document.querySelector("h1")?.focus();
document.querySelector(".sideways")?.scrollTo(100, 0);
chooseWithArrows([...document.querySelectorAll<HTMLElement>("[role=radio]")]);
