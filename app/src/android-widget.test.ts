// What goes over to the widget of an Android phone: every view once, and every picture once.
import { beforeEach, expect, it, vi } from "vitest";
import { followWidget } from "./android-widget.ts";
import type { FollowWidget, WidgetView } from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";
import type { Words } from "./shell/words/index.ts";

const viewWith = (level: string, ...pictures: readonly string[]): WidgetView => ({
  name: "Quill",
  level,
  goOn: "Continue",
  days: [],
  pictures: new Map(pictures.map((name) => [name, () => Promise.resolve(new Blob([name]))])),
});

/** Node has no `FileReader`. */
class MadeUpReader extends EventTarget {
  result = "";
  readAsDataURL(picture: Blob): void {
    void picture.text().then((text) => {
      this.result = `data:;base64,${btoa(text)}`;
      this.dispatchEvent(new Event("loadend"));
    });
  }
}

beforeEach(() => {
  vi.stubGlobal("FileReader", MadeUpReader);
});

it("draws only what the phone does not have, and says nothing twice", async () => {
  const nativePromise =
    vi.fn<(plugin: string, method: string, options: object) => Promise<unknown>>();
  nativePromise.mockResolvedValue({ pictures: ["lively"] });
  let show: Parameters<FollowWidget>[0]["show"] | undefined;
  const follow: FollowWidget = (widget) => {
    show = widget.show;
  };
  const module = {
    id: "feature.companion",
    slots: { "app.widget": () => Promise.resolve(follow) },
  };
  // because the widget asks nothing else of the two
  const registry = { running: () => [module], contextOf: () => ({}) } as unknown as Registry;
  await followWidget({ nativePromise }, registry, {} as unknown as Words);

  show?.(viewWith("Level 1", "lively", "hungry"));
  show?.(viewWith("Level 1", "lively", "hungry"));
  show?.(viewWith("Level 2", "hungry"));
  show?.(viewWith("Level 3", "lively"));
  await vi.waitFor(() => {
    expect(nativePromise).toHaveBeenCalledTimes(4);
  });
  const [, ...shown] = nativePromise.mock.calls.map(([, , options]) => options);
  expect(shown).toMatchObject([
    { pictures: { hungry: btoa("hungry") } },
    { pictures: {} },
    { pictures: { lively: btoa("lively") } }, // the phone has forgotten it meanwhile
  ]);
  expect(JSON.parse((shown[0] as { view: string }).view)).toEqual({
    name: "Quill",
    level: "Level 1",
    goOn: "Continue",
    days: [],
  });
});
