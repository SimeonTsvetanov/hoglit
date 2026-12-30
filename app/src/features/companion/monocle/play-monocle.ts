// The movements of the hedgehog with its monocle. Each piece is moved once in each way, so that the browser moves it by itself,
// beside the work of the page.
import { movementsOf } from "./through-glass.ts";

/** When each movement begins and how long it takes, in milliseconds. */
const HOP = { delay: 0, duration: 340 } as const;
const RAISE = { delay: 180, duration: 260 } as const;
const UNFOLD = { delay: 400, duration: 280 } as const;
const APPEAR = { delay: 610, duration: 110 } as const;
const THROUGH = { delay: 720, duration: 560 } as const;

/** Slow at first, while the eye still looks for the way, and soft at the end. */
const INTO = "cubic-bezier(0.7, 0, 0.5, 1)";

/** So many times larger the picture is seen in the small glass than in the window: there it would be a stamp. */
const NEARER = 2.4;

/** Where the ring is folded, from the middle of the glass and in its radius: the hinge of monocle.svg. */
const HINGE = 38 / 46;

function find(scene: Element, selector: string): HTMLElement {
  const piece = scene.querySelector<HTMLElement>(selector);
  if (piece === null) throw new Error(`monocle.tsx draws no ${selector}: add it there.`);
  return piece;
}

/**
 * Plays it once.
 *
 * @param seen - What is seen in the glass. It is as large as the scene.
 * @param onEnd - Called when `seen` stands in its place.
 * @returns What takes every movement back.
 */
export function playMonocle(scene: HTMLElement, seen: HTMLElement, onEnd: () => void): () => void {
  const [room, glass] = [scene, find(scene, ".monocle-glass")].map((one) =>
    one.getBoundingClientRect(),
  ) as [DOMRect, DOMRect]; // because of the two elements
  const radius = glass.width / 2;
  const eye = { x: glass.left - room.left + radius, y: glass.top - room.top + radius };
  const [world, ring] = [find(scene, ".monocle-world"), find(scene, ".monocle-ring")];
  const box = ring.getBoundingClientRect();
  const hinge = [eye.x + room.left - box.left, eye.y + room.top - box.top]
    .map((middle) => `${String(middle + radius * HINGE)}px`)
    .join(" ");
  world.style.transformOrigin = `${String(eye.x)}px ${String(eye.y)}px`;
  ring.style.transformOrigin = hinge;
  const way = movementsOf({ window: room, eye, radius });

  const playing = [
    find(scene, ".monocle-figure").animate(
      [
        { transform: "translateY(90cqb)", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: "translateY(-5%)", offset: 0.7, easing: "ease-in" },
        { transform: "none" },
      ],
      { ...HOP, fill: "both" },
    ),
    find(scene, ".monocle-hand").animate(
      [{ transform: "translate(2%, 9%) rotate(24deg)" }, { transform: "none" }],
      { ...RAISE, fill: "both", easing: "cubic-bezier(0.3, 0, 0.3, 1.25)" },
    ),
    ring.animate(
      [
        { transform: "rotate(172deg)", easing: "ease-in" },
        { transform: "rotate(-14deg)", offset: 0.7, easing: "ease-out" },
        { transform: "none" },
      ],
      { ...UNFOLD, fill: "both" },
    ),
    seen.animate({ opacity: [0, 1] }, { ...APPEAR, fill: "both" }),
    ...Array.from(seen.children, (picture) =>
      picture.animate(
        { transform: [`scale(${String(NEARER)})`, "none"] },
        { ...THROUGH, fill: "both", easing: INTO },
      ),
    ),
    world.animate({ transform: [...way.world] }, { ...THROUGH, fill: "both", easing: INTO }),
    world.animate({ opacity: [1, 1, 0] }, { ...THROUGH, fill: "both", easing: "linear" }),
  ];
  const last = seen.animate(
    { transform: [...way.seen] },
    { ...THROUGH, fill: "both", easing: INTO },
  );
  last.onfinish = onEnd;
  return () => {
    last.onfinish = null;
    for (const one of [...playing, last]) one.cancel();
  };
}
