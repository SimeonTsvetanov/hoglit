// What the widget on the home screen of a phone shows of the hedgehog, told anew whenever that changes. The app does it through
// the slot `app.widget`, once there is a widget.
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { localTimeOf } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { readMoment } from "../../../shell/daylight/index.ts";
import type { FollowWidget, WidgetView } from "../../../shell/layers/index.ts";
import { fillText, type Words } from "../../../shell/words/index.ts";
import { type CompanionView, createCompanionStore } from "../companion-store.ts";
import { drawPortrait, type Portrayed } from "../portrait/draw-portrait.ts";
import { followChanges } from "../tell-companions.ts";
import { wornBy } from "../wardrobe/worn.ts";
import { companionWords } from "../words.ts";
import { type DayAhead, listDaysAhead } from "./days-ahead.ts";
import { widgetWords } from "./widget-words.ts";

/** How many pixels the boat is wide: sharp on every phone, and still a small file. */
const WIDTH = 480;

/** Tells the widget now, and again after each change. */
export const followWidget: FollowWidget = ({ context, words, show }) => {
  const store = createCompanionStore({
    storage: context.bodyOf(storagePort),
    today: () => localTimeOf(readMoment()).day,
  });
  const tell = async (): Promise<void> => {
    const view = store.current();
    if (view.state !== "read") return; // what the widget shows was true, and stays
    await Promise.all([words.load(companionWords), words.load(widgetWords)]);
    const told = describe(view, words);
    if (told !== undefined) show(told);
  };
  const tellAnew = (): void => {
    tell().catch((cause: unknown) => {
      console.warn("The widget keeps what it shows:", cause);
    });
  };
  store.subscribe(tellAnew);
  words.subscribe(tellAnew);
  followChanges(store.reload);
  document.addEventListener("visibilitychange", () => void store.reload());
  void store.reload();
};

/** Puts everything into words. `undefined` while they are not there in a language that was just chosen. */
function describe(
  { records, goal, name, outfit }: Extract<CompanionView, { readonly state: "read" }>,
  words: Words,
): WidgetView | undefined {
  const texts = words.textsOf(companionWords);
  const own = words.textsOf(widgetWords);
  if (texts === undefined || own === undefined) return undefined;
  const level = levelOf(growthOf(records.sessions, records.earlierGrowth));
  const amountOf = ({ minutes, goal: wanted }: DayAhead): string =>
    fillText(texts[minutes > wanted ? "day.over" : "day.of"], {
      minutes: String(minutes),
      goal: String(wanted),
    });
  const portraits = new Map<string, Portrayed>();
  const days = listDaysAhead(records, goal).map((day) => {
    const who = { age: ageOf(level), mood: day.mood, chosen: outfit };
    const picture = nameOf(who);
    portraits.set(picture, who);
    const amount = amountOf(day);
    const today = fillText(texts["day.today"], { amount });
    return { from: day.from, amount, today, share: day.share, picture };
  });
  return {
    name: name ?? texts["screen.title"],
    level: fillText(texts["growth.level"], { level: String(level) }),
    goOn: own["widget.goOn"],
    days,
    pictures: new Map([...portraits].map(([id, who]) => [id, () => drawPortrait(who, WIDTH)])),
  };
}

/** Names a portrait by what is seen on it. */
const nameOf = ({ age, mood, chosen }: Portrayed): string =>
  [age, mood, ...wornBy(age, chosen)].join("-");
