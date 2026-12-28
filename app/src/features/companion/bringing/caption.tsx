// The few words of the window: a small one over the scene that asks to wait, and below it what the hedgehog says.
import type { ReactNode } from "react";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { Choice } from "./choose-scene.ts";
import type { Moment } from "./scene-props.ts";
import type { ShownArrival } from "./use-arrival.ts";
import type { Told } from "./use-play.ts";
import { type BringingKey, bringingWords } from "../words.ts";

type Lines = Readonly<Record<Exclude<Moment, "pulls">, BringingKey>>;

/** What each voice says in each scene. */
const LINES: Readonly<Record<Choice["voice"], Readonly<Record<Choice["kind"], Lines>>>> = {
  one: {
    rope: { waits: "one.rope.waits", nearly: "one.rope.nearly", there: "one.rope.there" },
    fishing: {
      waits: "one.fishing.waits",
      nearly: "one.fishing.nearly",
      there: "one.fishing.there",
    },
  },
  two: {
    rope: { waits: "two.rope.waits", nearly: "two.rope.nearly", there: "two.rope.there" },
    fishing: {
      waits: "two.fishing.waits",
      nearly: "two.fishing.nearly",
      there: "two.fishing.there",
    },
  },
  three: {
    rope: { waits: "three.rope.waits", nearly: "three.rope.nearly", there: "three.rope.there" },
    fishing: {
      waits: "three.fishing.waits",
      nearly: "three.fishing.nearly",
      there: "three.fishing.there",
    },
  },
};

interface CaptionProps extends Told, Pick<ShownArrival, "number" | "count"> {
  readonly choice: Choice;
}

/** Says what happens, which book of several it is, and how much of the file is there. */
export function Caption({ choice, moment, percent, number, count }: CaptionProps): ReactNode {
  const say = useWords(bringingWords);
  const { kind, voice } = choice;
  const isPulling = moment === "pulls";
  const line = LINES[voice][kind][isPulling ? "waits" : moment];
  const hasCall = voice === "one" && kind === "rope" && (isPulling || moment === "waits");
  return (
    <div className="bringing-caption">
      <p role="status">
        {say(line)}
        {/* It comes with each pull, too often for a voice. Its place is kept, or the line would jump. */}
        {hasCall && (
          <span className="bringing-call" data-calls={isPulling} aria-hidden="true">
            {say("one.rope.pulls")}
          </span>
        )}
      </p>
      {count > 1 && (
        <span className="bringing-count">
          {fillText(say("count"), { number: String(number), count: String(count) })}
        </span>
      )}
      <strong className="bringing-percent">
        {fillText(say("percent"), { percent: String(percent) })}
      </strong>
    </div>
  );
}

/** Asks to wait, in small letters on the sky: the picture stays what one looks at. It goes when the book is there. */
export function PleaseWait({ moment, count }: Pick<CaptionProps, "moment" | "count">): ReactNode {
  const say = useWords(bringingWords);
  return (
    <p className="bringing-wait" data-over={moment === "there"}>
      {say(count > 1 ? "wait.more" : "wait.one")}
    </p>
  );
}
