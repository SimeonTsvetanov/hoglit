// Two made-up features with a screen for every case the browser tests need. They show their own names: they have no
// words, and lint asks for none in a folder `test`.
import { defineModule, defineWords, type PlainErrorCode } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { Button } from "../../look/index.ts";
import { startMovement } from "../../motion/index.ts";
import { useRegistry, useRunningModules } from "../../registry/index.ts";
import { closeScreen, openScreen } from "../address.ts";
import { useBookId, useCurrentScreen } from "../current-screen.ts";
import type { Feature, HasBook, LoadComponent, ScreenName } from "../feature.ts";
import { useHasScreen } from "../screen-list.ts";
import { FailureNote } from "../ui/failure-note.tsx";
import { Part } from "../ui/part.tsx";
import { Screen } from "../ui/screen.tsx";
import { AgainAlert, AskAlert, LongAlert, TellAlert } from "./made-up-alerts.tsx";

/** Every one of these has a button to all the others. */
const LINKED: readonly ScreenName[] = [
  "companion.room",
  "main.shelf",
  "main.a",
  "main.b",
  "full.reader",
  "sheet.menu",
  "alert.ask",
];

/** Where those buttons lead. The last one is a book that loads late; an address without one cannot open it. */
const LINKS: readonly ScreenName[] = [...LINKED, "full.late"];

/** The books that the test page has on its shelf. */
const BOOKS: readonly string[] = ["a1", "b2"];
const hasBook: HasBook = (bookId) => Promise.resolve(BOOKS.includes(bookId));

/** Has a button to every screen, and one that also closes the screen it stands on; and one to each book. */
function LinkedScreen(): ReactNode {
  const { name } = useCurrentScreen();
  const bookId = useBookId();
  return (
    <Screen title={name}>
      {bookId !== undefined && <input aria-label="note" placeholder={`book ${bookId}`} />}
      {BOOKS.map((one) => (
        <Button
          key={one}
          onClick={() => {
            openScreen("full.reader", { bookId: one });
          }}
        >{`read ${one}`}</Button>
      ))}
      {LINKS.flatMap((one) => [
        <Button
          key={one}
          onClick={() => {
            openScreen(one);
          }}
        >{`open ${one}`}</Button>,
        <Button
          key={`${one} instead`}
          onClick={() => {
            closeScreen(name);
            openScreen(one);
          }}
        >{`${one} instead`}</Button>,
      ])}
    </Screen>
  );
}

/** Has more than a page can show, and a field to write into. */
function LongScreen(): ReactNode {
  return (
    <Screen title="main.long">
      {Array.from({ length: 60 }, (_, line) => (
        <p key={line}>{`line ${String(line)}`}</p>
      ))}
      <input aria-label="field" />
    </Screen>
  );
}

/** Is one large link, so that a tap anywhere on it follows that. */
function LinkScreen(): ReactNode {
  return (
    <Screen title="main.link">
      <a href="/window/">
        <p>{"a link ".repeat(400)}</p>
      </a>
    </Screen>
  );
}

/** Uses the first Escape itself, as a menu inside a screen does. */
function KeysScreen(): ReactNode {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <Screen title="main.keys">
      <input
        aria-label="field"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !isOpen) return;
          event.preventDefault();
          setIsOpen(false);
        }}
      />
      {isOpen && <p>menu</p>}
    </Screen>
  );
}

/** Has no Close, as the first run. */
function OwnWayOutScreen(): ReactNode {
  return (
    <Screen title="main.own-way-out" hasClose={false}>
      <p>start</p>
    </Screen>
  );
}

/** Moves for 200 ms at a press, and tells the times it was drawn at. */
function MovingScreen(): ReactNode {
  const [drawnAt, setDrawnAt] = useState<readonly number[]>([]);
  return (
    <Screen title="main.moving">
      <Button
        onClick={() => {
          const times: number[] = [];
          startMovement((elapsedMs) => {
            times.push(elapsedMs);
            if (elapsedMs < 200) return "moving";
            setDrawnAt(times);
            return "still";
          });
        }}
      >
        move
      </Button>
      <output>{drawnAt.join(" ")}</output>
    </Screen>
  );
}

function FaultyScreen(): ReactNode {
  throw new Error("made up: this screen cannot be drawn");
}

/** Holds the sections of the running modules, like Settings, and a switch for the second feature. */
function SectionsScreen(): ReactNode {
  const { setPersonal } = useRegistry();
  const hasExtra = useHasScreen("sheet.extra");
  const [failed, setFailed] = useState<PlainErrorCode>();
  return (
    <Screen title="main.sections">
      {useRunningModules().map((module) => {
        const load = "settings" in module ? module.settings.load : undefined;
        return load && <Part key={module.id} of={module} load={load} />;
      })}
      <Button
        onClick={() => {
          openScreen("sheet.extra");
        }}
      >{`extra is ${hasExtra ? "on" : "off"}`}</Button>
      {(["RECORD_NEWER", "PART_NOT_SHOWN"] as const).map((code) => (
        <Button
          key={code}
          onClick={() => {
            setFailed(code);
          }}
        >{`fail with ${code}`}</Button>
      ))}
      {failed && <FailureNote failure={{ code: failed }} />}
      <Button onClick={() => void setPersonal("feature.made-up-extra", !hasExtra)}>switch</Button>
    </Screen>
  );
}

/** Turns off its own module while it is open. */
function ExtraScreen(): ReactNode {
  const { setPersonal } = useRegistry();
  return (
    <Screen title="sheet.extra">
      <Button onClick={() => void setPersonal("feature.made-up-extra", false)}>turn me off</Button>
    </Screen>
  );
}

/** Makes a screen that both features have, and that turns the second one on and off. */
const twinOf = (owner: string) =>
  function TwinScreen(): ReactNode {
    const { setPersonal, offBy } = useRegistry();
    const isOff = offBy("feature.made-up-extra") !== undefined;
    return (
      <Screen title={`twin of ${owner}`}>
        <Button onClick={() => void setPersonal("feature.made-up-extra", isOff)}>switch</Button>
      </Screen>
    );
  };

const now =
  (component: Awaited<ReturnType<LoadComponent>>): LoadComponent =>
  () =>
    Promise.resolve(component);
const noText = () => Promise.resolve({ default: { "public.sentence": "Made up" } });
/** Files of their own, so that a test can hold them back or lose them on the way. */
const lateScreen: LoadComponent = () => import("./late-screen.tsx").then((file) => file.LateScreen);
const lateWords = () => import("./late-words.json");

const COMMON = {
  wave: 1,
  what: "Screens for the tests of shell.layers",
  needs: ["shell.layers", "shell.look", "shell.motion", "shell.registry"],
  emits: [],
  hears: {},
  publicWords: { sentence: "public.sentence", questions: [] },
} as const;

/** Describes the feature with most of the screens, the home screen among them. */
export const madeUpFeature = defineModule({
  ...COMMON,
  id: "feature.made-up",
  switchedOff: "never",
  words: defineWords({ en: noText, bg: noText }),
  slots: {
    ...Object.fromEntries(LINKED.map((name) => [name, now(LinkedScreen)])),
    "alert.ask": now(AskAlert),
    "alert.again": now(AgainAlert),
    "alert.tell": now(TellAlert),
    "alert.long": now(LongAlert),
    "alert.late": lateScreen,
    "app.has-book": () => Promise.resolve(hasBook),
    "main.long": now(LongScreen),
    "main.link": now(LinkScreen),
    "main.keys": now(KeysScreen),
    "main.own-way-out": now(OwnWayOutScreen),
    "main.moving": now(MovingScreen),
    "main.faulty": now(FaultyScreen),
    "main.sections": now(SectionsScreen),
    "main.twin": now(twinOf("made-up")),
    "main.late": lateScreen,
    "companion.late": lateScreen,
    "full.late": lateScreen,
  },
  settings: {
    place: "reading",
    load: () => import("./late-section.tsx").then((file) => file.LateSection),
  },
} satisfies Feature);

/** Describes a feature with a switch, which can go while its screen is open. Its words come late. */
export const madeUpExtra = defineModule({
  ...COMMON,
  id: "feature.made-up-extra",
  switchedOff: { by: ["personal"], readerNotices: "One screen less" },
  words: defineWords({ en: lateWords, bg: lateWords }),
  slots: { "sheet.extra": now(ExtraScreen), "main.twin": now(twinOf("extra")) },
} satisfies Feature);
