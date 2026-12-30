// The screen of the free books: what one looks for, and all that fits it as covers.
import { type ReactNode, useDeferredValue, useEffect, useState } from "react";
import { Screen } from "../../../shell/layers/index.ts";
import { type Segment, Segments, SearchField } from "../../../shell/look/index.ts";
import {
  fillText,
  type Say,
  useLanguage,
  useLaterWords,
  useSayCount,
  useWords,
} from "../../../shell/words/index.ts";
import { createFinder, type Wish } from "../find-books.ts";
import {
  type FreeBook,
  LIST_LANGUAGES,
  type ListLanguage,
  type Medium,
  TOPICS,
  type Topic,
} from "../free-book.ts";
import { loadList } from "../load-lists.ts";
import { cataloguesWords, freeWords } from "../words.ts";
import { FreeCovers } from "./free-covers.tsx";
import "./catalogue.css";

/** The part for the slot `main.free-books`. */
export function FreeBooksScreen(): ReactNode {
  const say = useWords(cataloguesWords);
  const words = useLaterWords(freeWords);
  if (words === "missing") throw new Error("The texts of the free books did not load.");
  return (
    <Screen title={say("title")} isWide>
      {words === "there" && <Catalogue />}
    </Screen>
  );
}

function Catalogue(): ReactNode {
  const say = useWords(freeWords);
  const [medium, setMedium] = useState<Medium>("text");
  const [typed, setTyped] = useState("");
  const [topic, setTopic] = useState<Topic>();
  // The letters come at once, and the covers as soon as they can.
  const wish = useDeferredValue<Wish>({ typed, topic });
  const lists = useLists(medium);
  const found = lists.map(({ language, find }) => ({ language, books: find(wish) }));
  const count = found.reduce((sum, { books }) => sum + books.length, 0);
  const isThere = lists.length > 0;
  return (
    <div className="catalogue">
      <Segments label={say("medium")} choices={mediaIn(say)} chosen={medium} onChoose={setMedium} />
      <SearchField
        label={say("search.label")}
        hint={say("search.hint")}
        clear={say("search.clear")}
        typed={typed}
        onType={setTyped}
      >
        {isThere && <HowMany count={count} typed={typed} />}
      </SearchField>
      <Topics chosen={topic} onChoose={setTopic} />
      {isThere && (
        <FreeCovers
          of={`${wish.topic ?? ""} ${wish.typed}`}
          parts={found.map(({ language, books }) => ({ title: say(`in.${language}`), books }))}
        />
      )}
    </div>
  );
}

const mediaIn = (say: Say<"medium.text" | "medium.audio">): readonly Segment<Medium>[] => [
  { value: "text", text: say("medium.text") },
  { value: "audio", text: say("medium.audio") },
];

function HowMany({ count, typed }: { readonly count: number; readonly typed: string }): ReactNode {
  const say = useWords(freeWords);
  const sayCount = useSayCount(freeWords);
  if (count > 0) return sayCount("count", count);
  const looked = typed.trim();
  return looked === "" ? say("none.topic") : fillText(say("none"), { typed: looked });
}

interface TopicsProps {
  /** Missing for all of them. */
  readonly chosen: Topic | undefined;
  readonly onChoose: (topic: Topic | undefined) => void;
}

/** One line that is moved with the finger: nine topics would fill a third of a phone. */
function Topics({ chosen, onChoose }: TopicsProps): ReactNode {
  const say = useWords(freeWords);
  return (
    <div className="catalogue-topics" role="group" aria-label={say("topics")}>
      {[undefined, ...TOPICS].map((topic) => (
        <button
          key={topic ?? "all"}
          type="button"
          className="catalogue-topic"
          aria-pressed={topic === chosen}
          onFocus={({ currentTarget }) => {
            // Chromium leaves a button where it is when a part of it can be seen.
            currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
          }}
          onClick={() => {
            onChoose(topic);
          }}
        >
          {say(`topic.${topic ?? "all"}`)}
        </button>
      ))}
    </div>
  );
}

interface ReadyList {
  readonly language: ListLanguage;
  readonly find: (wish: Wish) => readonly FreeBook[];
}

/** The lists of a medium, that in the language of the app first. None while they load, which is a moment. */
function useLists(medium: Medium): readonly ReadyList[] {
  const [language] = useLanguage();
  const [ready, setReady] = useState<{ medium: Medium; lists: readonly ReadyList[] }>();
  const [failure, setFailure] = useState<unknown>();
  useEffect(() => {
    let isOver = false;
    const order = LIST_LANGUAGES.toSorted(
      (one, other) => Number(other === language) - Number(one === language),
    );
    Promise.all(
      order.map(async (of) => ({ language: of, find: createFinder(await loadList(medium, of)) })),
    ).then((lists) => {
      if (!isOver) setReady({ medium, lists });
    }, setFailure);
    return () => {
      isOver = true;
    };
  }, [medium, language]);
  if (failure !== undefined) {
    throw new Error("The list of the free books did not load.", { cause: failure });
  }
  return ready?.medium === medium ? ready.lists : [];
}
