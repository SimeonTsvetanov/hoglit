// The storage of a tour. The ship in it is finished; what the visitor changes there is forgotten with the tour, and nothing of it ever
// reaches the storage of the reader. Everything else, such as the books and the name of the hedgehog, is read where it is.
import {
  CABIN_COLOURS,
  OPENED_FINDS,
  OPENED_FINDS_ID,
  OUTFIT,
  OUTFIT_ID,
  ROOM_THING,
  VOYAGE,
  VOYAGE_ID,
} from "@app/core/companion";
import type { FactKind, RecordKind, Stored } from "@app/core/contracts";
import { REWARD, REWARDS } from "@app/core/rewards";
import type { StoragePort } from "@app/platform/storage";
import { FINISHED_VOYAGE, FULL_WARDROBE, placeEverything } from "./finished-ship.ts";

/** Every step of the hedgehog so far, however many there are. */
const ALL_FINDS = Number.MAX_SAFE_INTEGER;

/** The records of the kinds that the tour has for itself, by the name of the kind and then by their id. */
type Kept = ReadonlyMap<string, Map<string, unknown>>;

function finishedRecords(): Kept {
  const kept = new Map<string, Map<string, unknown>>();
  const keep = <Fields>(kind: RecordKind<Fields>, records: Iterable<readonly [string, Fields]>) => {
    const { name, version } = kind;
    kept.set(name, new Map(Array.from(records, ([id, own]) => [id, { ...own, id, version }])));
  };
  keep(VOYAGE, [[VOYAGE_ID, FINISHED_VOYAGE]]);
  keep(OUTFIT, [[OUTFIT_ID, FULL_WARDROBE]]);
  keep(OPENED_FINDS, [[OPENED_FINDS_ID, { count: ALL_FINDS }]]);
  keep(
    ROOM_THING,
    Array.from(placeEverything(), ([code, place]) => [code, { place }] as const),
  );
  keep(
    REWARD,
    REWARDS.map(({ code }) => [code, { isSeen: true }] as const),
  );
  keep(CABIN_COLOURS, []);
  return kept;
}

/** Creates it over the storage of the reader. */
export function createTourStorage(real: StoragePort): StoragePort {
  const kept = finishedRecords();
  // The records of a kind were written with this very kind, here or in `change`.
  const own = <Fields>({ name }: FactKind<Fields> | RecordKind<Fields>) =>
    kept.get(name) as Map<string, Stored<Fields>> | undefined;
  return {
    ...real,
    read: async (kind, id) => {
      const records = own(kind);
      return records ? { ok: true, value: records.get(id) } : real.read(kind, id);
    },
    list: async (kind) => {
      const records = own(kind as RecordKind<never>);
      return records
        ? { ok: true, value: { records: [...records.values()], unread: [] } }
        : real.list(kind);
    },
    change: async (kind, id, next) => {
      const records = own(kind);
      if (records === undefined) return real.change(kind, id, next);
      records.set(id, { ...next(records.get(id)), id, version: kind.version });
      return { ok: true, value: undefined };
    },
    remove: async (kind, id) => {
      const records = own(kind);
      if (records === undefined) return real.remove(kind, id);
      records.delete(id);
      return { ok: true, value: undefined };
    },
  };
}
