import { CABINS, FURNITURE, GIFTS, ROOM_THING, VOYAGE, VOYAGE_ID } from "@app/core/companion";
import { REWARDS } from "@app/core/rewards";
import type { StoragePort } from "@app/platform/storage";
import { describe, expect, it, vi } from "vitest";
import { cabinOf, type GiftPlace, placesIn } from "../room/gift-places.ts";
import { placeEverything } from "./finished-ship.ts";
import { createTourStorage } from "./tour-storage.ts";

describe("placeEverything", () => {
  const things = placeEverything();
  const places = [...things.values()].filter((place) => place !== undefined);

  it("leaves nothing out and puts no two things into one place", () => {
    expect(things.size).toBe(FURNITURE.length + GIFTS.length + REWARDS.length);
    expect(new Set(places).size).toBe(places.length);
  });

  it("leaves no place free for which something still lies in the chest", () => {
    const filled = new Set<GiftPlace>(places);
    const free = CABINS.flatMap(({ code }) => placesIn(code)).filter((name) => !filled.has(name));
    expect(free.filter((name) => !name.endsWith("garland") && !name.endsWith("rug"))).toEqual([]);
  });

  it("furnishes every cabin with its own set", () => {
    expect(cabinOf(things.get("furn.galley.stove") ?? "floor")).toBe("galley");
    expect(cabinOf(things.get("furn.reading.armchair") ?? "floor")).toBe("library");
  });
});

describe("createTourStorage", () => {
  const real = { change: vi.fn(), remove: vi.fn(), read: vi.fn(), list: vi.fn() };
  const storage = createTourStorage(real as unknown as StoragePort);

  it("changes what is on the ship only for itself", async () => {
    await storage.change(ROOM_THING, "mug", () => ({ place: "sill" }));
    const list = await storage.list(ROOM_THING);
    expect(list.ok && list.value.records.find(({ id }) => id === "mug")?.place).toBe("sill");
    const voyage = await storage.read(VOYAGE, VOYAGE_ID);
    expect(voyage).toMatchObject({ ok: true, value: { level: 100, cabins: CABINS.length } });
    expect(real.change).not.toHaveBeenCalled();
    expect(real.list).not.toHaveBeenCalled();
  });
});
