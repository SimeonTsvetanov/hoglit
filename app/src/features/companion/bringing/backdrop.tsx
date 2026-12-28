// What both scenes have behind the hedgehog: the sun and the clouds before the sky of the look, and the water of the look.
import type { ReactNode } from "react";
import { part } from "./find-parts.ts";
import { COLOURS, thingOf } from "./pictures.ts";
import { HEIGHT, type Stage } from "./stage.ts";

/** The ids of the two gradients. Only one scene is ever drawn. */
const GLOW = "bringing-glow";
const SEA = "bringing-sea";

/** Draws it. The sky is the ground of the element around the scene. */
export function Backdrop({ stage: { width, sea, kind } }: { readonly stage: Stage }): ReactNode {
  const sun = { cx: width * 0.3, cy: kind === "rope" ? 206 : 214 };
  return (
    <>
      <defs>
        <radialGradient id={GLOW}>
          <stop offset="0" stopColor={COLOURS.sun} />
          <stop offset="1" stopColor={COLOURS.sun} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={SEA} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="bringing-far" />
          <stop offset=".3" className="bringing-near" />
          <stop offset="1" className="bringing-deep" />
        </linearGradient>
      </defs>
      <circle {...sun} r="140" className="bringing-glow" />
      <circle {...sun} r="46" fill={COLOURS.sun} />
      {/* Below the line that asks to wait: in the dark look its light letters could not be read on a cloud. */}
      <g {...part("clouds")} className="bringing-clouds">
        <use
          href={thingOf("cloud")}
          transform={`translate(${String(width * 0.06)} 138) scale(.8)`}
        />
        <use
          href={thingOf("cloud")}
          transform={`translate(${String(width * 0.4)} 104) scale(.55)`}
        />
        {width > 600 && (
          <use href={thingOf("cloud")} transform={`translate(${String(width * 0.62)} 128)`} />
        )}
      </g>
      <rect y={sea} width={width} height={HEIGHT - sea} className="bringing-water" />
    </>
  );
}
