// The small bar below the screens: what plays, how far its chapter is, and the buttons to pause it and to put it away. Where it
// stands, and that it hides over a book, is the work of shell.layers.
import { type OpenSound, openSound, type SoundState } from "@app/engines/player";
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { openScreen, useBookOverBar } from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { nowbarWords } from "../words.ts";
import { TinyCover } from "./tiny-cover.tsx";
import "./now-bar.css";

/** Shows the recording that is open, except over a book. A text that is opened pauses it: nobody follows two books at once. */
export function NowBar(): ReactNode {
  const sound = useSyncExternalStore(openSound.subscribe, openSound.current);
  const book = useBookOverBar();
  const isReading = book !== undefined && book !== "full.player";
  useEffect(() => {
    if (isReading) sound?.pause();
  }, [isReading, sound]);
  return sound && book === undefined ? <Bar sound={sound} /> : null;
}

function Bar({ sound }: { readonly sound: OpenSound }): ReactNode {
  const say = useWords(nowbarWords);
  const state = useSyncExternalStore(sound.subscribe, sound.current);
  const { chapter, position, isPlaying } = state;
  const line = useRef<HTMLDivElement>(null);
  const passed = (position - chapter.startsAt) / Math.max(1, chapter.endsAt - chapter.startsAt);
  useEffect(() => {
    line.current?.style.setProperty("--now-passed", String(Math.min(1, Math.max(0, passed))));
  }, [passed]);
  return (
    <section className="now-bar" aria-label={say("bar")}>
      <OpenButton sound={sound} state={state} />
      <BarButton
        name={say(isPlaying ? "pause" : "play")}
        sign={isPlaying ? "pause" : "play"}
        onPress={() => {
          sound.toggle();
        }}
      />
      <BarButton
        name={say("stop")}
        sign="close"
        onPress={() => {
          openSound.replace();
        }}
      />
      <div ref={line} className="now-bar-line" aria-hidden="true" />
    </section>
  );
}

interface OpenButtonProps {
  readonly sound: OpenSound;
  readonly state: SoundState;
}

/** The cover, the title and the chapter: all of it leads to the player, which also says why a sound has stopped. */
function OpenButton({ sound: { about }, state }: OpenButtonProps): ReactNode {
  const say = useWords(nowbarWords);
  const left = useTimeLeft(state);
  const title = about.title ?? say("noTitle");
  const chapter = useChapterName(about, state);
  return (
    <button
      type="button"
      className="now-bar-open"
      aria-label={fillText(say("open"), { title, place: chapter || left })}
      onClick={() => {
        openScreen("full.player", { bookId: about.bookId });
      }}
    >
      <TinyCover cover={about.cover} />
      <span className="now-bar-words">
        <span className="now-bar-title" lang={about.language}>
          {title}
        </span>
        {state.failure ? (
          <span className="now-bar-place">{say("failed")}</span>
        ) : (
          <span className="now-bar-place">
            <span className="now-bar-chapter">{chapter}</span>
            <span className="now-bar-left">{left}</span>
          </span>
        )}
      </span>
    </button>
  );
}

/** What the chapter is called; nothing in a recording that has only one. */
function useChapterName(
  { chapterCount }: OpenSound["about"],
  { chapter: { title, number } }: SoundState,
): string {
  const say = useWords(nowbarWords);
  if (chapterCount < 2) return "";
  return title.trim() || fillText(say("chapter"), { number: String(number + 1) });
}

/** How long the chapter still lasts at the chosen speed, in minutes: the last one that has begun counts. */
function useTimeLeft({ chapter, position, speed }: SoundState): string {
  const say = useWords(nowbarWords);
  const [language] = useLanguage();
  const minutes = Math.max(1, Math.ceil((chapter.endsAt - position) / speed / 60));
  const time = new Intl.NumberFormat(language, {
    style: "unit",
    unit: "minute",
    unitDisplay: "short",
  }).format(minutes);
  return fillText(say("left"), { time });
}

interface BarButtonProps {
  readonly name: string;
  readonly sign: IconName;
  readonly onPress: () => void;
}

/** Not the round `IconButton`: two of these beside the title would be heavier than the title. */
function BarButton({ name, sign, onPress }: BarButtonProps): ReactNode {
  return (
    <button
      type="button"
      className="now-bar-button"
      aria-label={name}
      title={name}
      onClick={onPress}
    >
      <Icon name={sign} />
    </button>
  );
}
