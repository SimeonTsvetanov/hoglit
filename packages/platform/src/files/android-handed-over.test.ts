// What another Android app hands over, on a bridge that is made up. The rest of the body is that of the browser and has its kit
// there; a real phone is asked in tests/e2e/android.
import { describe, expect, it, vi } from "vitest";
import { type FilesBridge, takeHandedOver } from "./android-handed-over.ts";
import type { Delivery } from "./port.ts";
import { describeFiles } from "./test/bench.ts";

type HandedOver = Parameters<Parameters<FilesBridge["nativeCallback"]>[3]>[0];

/** Hands this over as Kotlin does, and returns what the page delivers. */
async function handOver(handed: HandedOver): Promise<Delivery | undefined> {
  vi.stubGlobal("fetch", (address: string) =>
    address === "/broken"
      ? Promise.reject(new TypeError("Failed to fetch"))
      : Promise.resolve(
          address === "/gone" ? new Response("", { status: 404 }) : new Response("In the woods"),
        ),
  );
  const deliver = vi.fn<(delivery: Delivery) => void>();
  takeHandedOver(
    {
      nativeCallback: (_plugin, _method, _options, answer) => {
        answer(handed);
      },
    },
    deliver,
  );
  await vi.waitFor(() => {
    if (handed !== null) expect(deliver).toHaveBeenCalledOnce();
  });
  return deliver.mock.lastCall?.[0];
}

describe("a file from another Android app", () => {
  it("comes with its name, its bytes and its way", async () => {
    const files = [{ name: "Морето.epub", address: "/there" }];
    const delivery = await handOver({ way: "shareIn", files });
    expect(delivery).toMatchObject({ way: "shareIn", refused: [] });
    expect(await describeFiles(delivery?.files ?? [])).toEqual([
      { kind: "file", name: "Морето.epub", text: "In the woods" },
    ]);
  });

  it("is refused by its name when the other app does not give it, and the others still come", async () => {
    const delivery = await handOver({
      way: "openWith",
      files: [
        { name: "a.epub", address: "/gone" },
        { name: "b.epub", address: "/there" },
        { name: "c.epub", address: "/broken" },
      ],
    });
    expect(delivery?.files.map(({ name }) => name)).toEqual(["b.epub"]);
    expect(delivery?.refused).toMatchObject([
      { name: "a.epub", error: { code: "FILE_NOT_READ" } },
      { name: "c.epub", error: { code: "FILE_NOT_READ" } },
    ]);
  });

  it("is answered also when there was none", async () => {
    expect(await handOver({ way: "shareIn", files: [] })).toMatchObject({
      files: [],
      refused: [{ name: "", error: { code: "FILE_NOT_READ" } }],
    });
  });

  it("is not made up when the phone answers nothing", async () => {
    expect(await handOver(null)).toBeUndefined();
  });
});
